"""Black-box acceptance and end-to-end tests for flowise_adk_poc."""

from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

import pytest
from google.adk.agents import BaseAgent

from flowise_adk_poc import (
    FlowParseError,
    compile_to_adk,
    parse_flowise_json,
    run_flowise_workflow,
)

POC_ROOT = Path(__file__).resolve().parents[1]
REPO_ROOT = POC_ROOT.parents[1]
SAMPLE_FLOW_PATH = POC_ROOT / "examples" / "sample_agentflow.json"


def test_compiled_root_agent_is_google_adk_base_agent() -> None:
    graph = parse_flowise_json(SAMPLE_FLOW_PATH)
    root_agent = compile_to_adk(graph)

    assert isinstance(root_agent, BaseAgent)
    assert root_agent.name


def test_sample_agentflow_high_priority_branch_e2e() -> None:
    result = run_flowise_workflow(SAMPLE_FLOW_PATH, "Analyze order #1234")

    assert result.session_id
    assert result.events
    assert result.final_response.strip() != ""
    assert result.session_state.get("order_id") == "1234"
    assert result.session_state.get("priority") == "high"

    visited_nodes = result.session_state.get("visited_nodes", [])
    assert "llmAgentflow_0" in visited_nodes
    assert "directReplyAgentflow_0" in visited_nodes
    assert "directReplyAgentflow_1" not in visited_nodes

    assert "llmAgentflow_0" in result.visited_agents
    assert "directReplyAgentflow_0" in result.visited_agents
    assert "1234" in result.final_response


def test_sample_agentflow_standard_else_branch_e2e() -> None:
    result = run_flowise_workflow(SAMPLE_FLOW_PATH, "General billing question")

    assert result.session_id
    assert result.events
    assert result.final_response.strip() != ""
    assert result.session_state.get("priority") == "standard"

    visited_nodes = result.session_state.get("visited_nodes", [])
    assert "directReplyAgentflow_1" in visited_nodes
    assert "llmAgentflow_0" not in visited_nodes
    assert "directReplyAgentflow_0" not in visited_nodes

    assert "directReplyAgentflow_1" in result.visited_agents
    assert "General billing question" in result.final_response


def test_cli_json_output_e2e() -> None:
    cmd = [
        sys.executable,
        "-m",
        "flowise_adk_poc.cli",
        "--flow",
        str(SAMPLE_FLOW_PATH),
        "--question",
        "Analyze order #1234",
        "--json",
    ]
    proc = subprocess.run(
        cmd,
        cwd=str(REPO_ROOT),
        capture_output=True,
        text=True,
        check=False,
    )

    assert proc.returncode == 0, f"CLI failed: stderr={proc.stderr}"
    payload = json.loads(proc.stdout)
    assert payload["session_id"]
    assert payload["event_count"] > 0
    assert payload["final_response"].strip() != ""
    assert payload["session_state"]["order_id"] == "1234"
    assert payload["session_state"]["priority"] == "high"
    assert "llmAgentflow_0" in payload["visited_agents"]
    assert "directReplyAgentflow_0" in payload["visited_agents"]


def test_synthetic_flow_ignores_sticky_notes() -> None:
    synthetic_flow = {
        "nodes": [
            {
                "id": "stickyNoteAgentflow_0",
                "type": "stickyNote",
                "position": {"x": 0, "y": 0},
                "data": {
                    "id": "stickyNoteAgentflow_0",
                    "name": "stickyNoteAgentflow",
                    "label": "Note 1",
                    "category": "Agent Flows",
                    "inputs": {"note": "Should be ignored"},
                },
            },
            {
                "id": "stickyNoteAgentflow_1",
                "type": "stickyNote",
                "position": {"x": 50, "y": 50},
                "data": {
                    "id": "stickyNoteAgentflow_1",
                    "name": "stickyNoteAgentflow",
                    "label": "Note 2",
                    "category": "Agent Flows",
                    "inputs": {"note": "Also ignored"},
                },
            },
            {
                "id": "startAgentflow_0",
                "type": "agentFlow",
                "position": {"x": 100, "y": 100},
                "data": {
                    "id": "startAgentflow_0",
                    "name": "startAgentflow",
                    "label": "Start",
                    "category": "Agent Flows",
                    "inputs": {"startInputType": "chatInput"},
                },
            },
            {
                "id": "directReplyAgentflow_0",
                "type": "agentFlow",
                "position": {"x": 300, "y": 100},
                "data": {
                    "id": "directReplyAgentflow_0",
                    "name": "directReplyAgentflow",
                    "label": "Reply",
                    "category": "Agent Flows",
                    "inputs": {"directReplyMessage": "Echo: {{ $flow.input }}"},
                },
            },
        ],
        "edges": [
            {
                "id": "edge_0",
                "source": "startAgentflow_0",
                "sourceHandle": "startAgentflow_0-output-0",
                "target": "directReplyAgentflow_0",
                "targetHandle": "directReplyAgentflow_0",
                "type": "agentFlow",
                "data": {"label": ""},
            }
        ],
    }

    graph = parse_flowise_json(json.dumps(synthetic_flow))
    assert "stickyNoteAgentflow_0" not in graph.nodes
    assert "stickyNoteAgentflow_1" not in graph.nodes
    assert set(graph.nodes.keys()) == {"startAgentflow_0", "directReplyAgentflow_0"}

    root_agent = compile_to_adk(graph)
    assert isinstance(root_agent, BaseAgent)

    result = run_flowise_workflow(synthetic_flow, "hello adk")
    assert result.final_response == "Echo: hello adk"


def test_parse_invalid_json_raises_flow_parse_error() -> None:
    with pytest.raises(FlowParseError):
        parse_flowise_json("{not valid json")


def test_parse_missing_start_node_raises_flow_parse_error() -> None:
    missing_start_flow = {
        "nodes": [
            {
                "id": "directReplyAgentflow_0",
                "type": "agentFlow",
                "position": {"x": 100, "y": 100},
                "data": {
                    "id": "directReplyAgentflow_0",
                    "name": "directReplyAgentflow",
                    "label": "Reply",
                    "category": "Agent Flows",
                    "inputs": {"directReplyMessage": "Hi"},
                },
            }
        ],
        "edges": [],
    }

    with pytest.raises(FlowParseError):
        parse_flowise_json(missing_start_flow)
