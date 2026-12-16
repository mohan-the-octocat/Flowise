"""Parser for Flowise workflow JSON (Agentflow v2 / Chatflow) into FlowGraph IR."""

from __future__ import annotations

import json
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any


IGNORED_NODE_NAMES = frozenset({"stickyNoteAgentflow", "stickyNote"})
START_NODE_NAMES = frozenset({"startAgentflow", "seqStart"})


class FlowParseError(ValueError):
    """Raised when a Flowise workflow JSON is invalid or missing required nodes."""


@dataclass(frozen=True)
class FlowNode:
    """Normalized representation of a Flowise ReactFlow node."""

    id: str
    name: str
    label: str
    category: str
    inputs: dict[str, Any] = field(default_factory=dict)
    outputs: dict[str, Any] = field(default_factory=dict)
    parent_node: str | None = None
    raw: dict[str, Any] = field(default_factory=dict)


@dataclass(frozen=True)
class FlowEdge:
    """Normalized representation of a Flowise ReactFlow edge."""

    id: str
    source: str
    source_handle: str
    target: str
    target_handle: str
    label: str = ""


@dataclass
class FlowGraph:
    """Intermediate Representation (IR) of a parsed Flowise workflow."""

    nodes: dict[str, FlowNode]
    edges: list[FlowEdge]
    start_node_id: str
    adjacency: dict[str, list[FlowEdge]] = field(default_factory=dict)
    reverse_adjacency: dict[str, list[FlowEdge]] = field(default_factory=dict)

    def get_node(self, node_id: str) -> FlowNode:
        if node_id not in self.nodes:
            raise FlowParseError(f"Unknown node id: {node_id!r}")
        return self.nodes[node_id]

    def outgoing_edges(self, node_id: str) -> list[FlowEdge]:
        return list(self.adjacency.get(node_id, []))

    def incoming_edges(self, node_id: str) -> list[FlowEdge]:
        return list(self.reverse_adjacency.get(node_id, []))


def _load_flow_dict(raw_json_or_dict: str | Path | dict[str, Any]) -> dict[str, Any]:
    data: Any
    if isinstance(raw_json_or_dict, Path):
        if not raw_json_or_dict.exists():
            raise FlowParseError(f"Workflow file not found: {raw_json_or_dict}")
        try:
            data = json.loads(raw_json_or_dict.read_text(encoding="utf-8"))
        except json.JSONDecodeError as exc:
            raise FlowParseError(f"Invalid JSON in {raw_json_or_dict}: {exc}") from exc
    elif isinstance(raw_json_or_dict, str):
        stripped = raw_json_or_dict.strip()
        if not stripped:
            raise FlowParseError("Empty workflow JSON string")
        # If caller passed a file path as a string, load from disk if it exists
        if not stripped.startswith("{") and Path(stripped).exists():
            return _load_flow_dict(Path(stripped))
        try:
            data = json.loads(stripped)
        except json.JSONDecodeError as exc:
            raise FlowParseError(f"Invalid workflow JSON: {exc}") from exc
    elif isinstance(raw_json_or_dict, dict):
        data = raw_json_or_dict
    else:
        raise FlowParseError(
            f"Expected JSON string, Path, or dict, got {type(raw_json_or_dict).__name__}"
        )

    if not isinstance(data, dict):
        raise FlowParseError("Workflow JSON root must be a JSON object")

    # Flowise IChatFlow records store the ReactFlow object serialized inside `flowData`
    if "flowData" in data and "nodes" not in data:
        flow_data = data["flowData"]
        if isinstance(flow_data, str):
            try:
                data = json.loads(flow_data)
            except json.JSONDecodeError as exc:
                raise FlowParseError(f"Invalid JSON in flowData field: {exc}") from exc
        elif isinstance(flow_data, dict):
            data = flow_data
        else:
            raise FlowParseError("flowData must be a JSON string or object")

    return data


def parse_flowise_json(raw_json_or_dict: str | Path | dict[str, Any]) -> FlowGraph:
    """Parse a Flowise Agentflow JSON string, file Path, or dict into a FlowGraph IR.

    Filters out non-executable sticky note nodes (`stickyNoteAgentflow`), validates
    that a `startAgentflow` node exists, and builds adjacency maps.
    """
    payload = _load_flow_dict(raw_json_or_dict)

    raw_nodes = payload.get("nodes")
    raw_edges = payload.get("edges", [])

    if not isinstance(raw_nodes, list) or not raw_nodes:
        raise FlowParseError("Workflow JSON must contain a non-empty 'nodes' list")
    if not isinstance(raw_edges, list):
        raise FlowParseError("Workflow JSON 'edges' must be a list")

    nodes: dict[str, FlowNode] = {}
    ignored_ids: set[str] = set()
    start_node_ids: list[str] = []

    for raw_node in raw_nodes:
        if not isinstance(raw_node, dict):
            raise FlowParseError("Each node entry must be an object")
        node_id = raw_node.get("id")
        node_data = raw_node.get("data")
        if not node_id or not isinstance(node_id, str):
            raise FlowParseError("Each node must have a non-empty string 'id'")
        if not isinstance(node_data, dict):
            raise FlowParseError(f"Node {node_id!r} must have a 'data' object")

        name = node_data.get("name")
        if not name or not isinstance(name, str):
            raise FlowParseError(f"Node {node_id!r} is missing 'data.name'")

        if name in IGNORED_NODE_NAMES:
            ignored_ids.add(node_id)
            continue

        node = FlowNode(
            id=node_id,
            name=name,
            label=str(node_data.get("label") or name),
            category=str(node_data.get("category") or ""),
            inputs=dict(node_data.get("inputs") or {}),
            outputs=dict(node_data.get("outputs") or {}),
            parent_node=raw_node.get("parentNode"),
            raw=raw_node,
        )
        nodes[node_id] = node
        if name in START_NODE_NAMES:
            start_node_ids.append(node_id)

    if not start_node_ids:
        raise FlowParseError(
            "Workflow must contain a 'startAgentflow' node as the entry point"
        )

    edges: list[FlowEdge] = []
    adjacency: dict[str, list[FlowEdge]] = {nid: [] for nid in nodes}
    reverse_adjacency: dict[str, list[FlowEdge]] = {nid: [] for nid in nodes}

    for idx, raw_edge in enumerate(raw_edges):
        if not isinstance(raw_edge, dict):
            raise FlowParseError(f"Edge at index {idx} must be an object")
        source = raw_edge.get("source")
        target = raw_edge.get("target")
        if not source or not target:
            raise FlowParseError(f"Edge at index {idx} must have 'source' and 'target'")

        if source in ignored_ids or target in ignored_ids:
            continue

        if source not in nodes:
            raise FlowParseError(f"Edge {idx} references unknown source node {source!r}")
        if target not in nodes:
            raise FlowParseError(f"Edge {idx} references unknown target node {target!r}")

        edge_data = raw_edge.get("data") or {}
        edge = FlowEdge(
            id=str(raw_edge.get("id") or f"edge_{idx}"),
            source=source,
            source_handle=str(raw_edge.get("sourceHandle") or ""),
            target=target,
            target_handle=str(raw_edge.get("targetHandle") or ""),
            label=str(edge_data.get("label") or "") if isinstance(edge_data, dict) else "",
        )
        edges.append(edge)
        adjacency[source].append(edge)
        reverse_adjacency[target].append(edge)

    return FlowGraph(
        nodes=nodes,
        edges=edges,
        start_node_id=start_node_ids[0],
        adjacency=adjacency,
        reverse_adjacency=reverse_adjacency,
    )
