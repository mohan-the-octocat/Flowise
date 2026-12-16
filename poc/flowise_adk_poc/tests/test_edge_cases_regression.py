"""Regression and boundary-case tests for flowise_adk_poc."""

from __future__ import annotations

import json
from pathlib import Path

from google.adk.agents import BaseAgent, LoopAgent

from flowise_adk_poc import compile_to_adk, parse_flowise_json, run_flowise_workflow

POC_ROOT = Path(__file__).resolve().parents[1]
SAMPLE_FLOW_PATH = POC_ROOT / "examples" / "sample_agentflow.json"


def test_ichatflow_flowdata_json_string_matches_dict() -> None:
    sample_dict = json.loads(SAMPLE_FLOW_PATH.read_text(encoding="utf-8"))
    as_str = {"id": "cf_1", "name": "OrderFlow", "flowData": json.dumps(sample_dict)}
    as_dict = {"id": "cf_1", "name": "OrderFlow", "flowData": sample_dict}

    res_str = run_flowise_workflow(as_str, "Analyze order #42")
    res_dict = run_flowise_workflow(as_dict, "Analyze order #42")

    assert res_str.final_response == res_dict.final_response
    assert res_str.session_state.get("order_id") == "42"
    assert res_str.session_state.get("priority") == "high"


def test_condition_without_else_branch_does_not_run_unmatched_branch() -> None:
    flow = {
        "nodes": [
            {
                "id": "startAgentflow_0",
                "data": {"name": "startAgentflow", "label": "Start", "inputs": {}},
            },
            {
                "id": "conditionAgentflow_0",
                "data": {
                    "name": "conditionAgentflow",
                    "label": "Cond",
                    "inputs": {
                        "conditions": [
                            {
                                "type": "string",
                                "value1": "{{ $flow.input }}",
                                "operation": "equal",
                                "value2": "MAGIC",
                            }
                        ]
                    },
                },
            },
            {
                "id": "directReplyAgentflow_0",
                "data": {
                    "name": "directReplyAgentflow",
                    "label": "MagicReply",
                    "inputs": {"directReplyMessage": "MATCHED"},
                },
            },
        ],
        "edges": [
            {
                "id": "e1",
                "source": "startAgentflow_0",
                "target": "conditionAgentflow_0",
            },
            {
                "id": "e2",
                "source": "conditionAgentflow_0",
                "sourceHandle": "conditionAgentflow_0-output-0",
                "target": "directReplyAgentflow_0",
            },
        ],
    }

    result = run_flowise_workflow(flow, "NOT_MAGIC")
    assert "directReplyAgentflow_0" not in result.session_state.get("visited_nodes", [])
    assert result.final_response != "MATCHED"


def test_loop_agentflow_compiles_loop_agent_and_terminates() -> None:
    loop_flow = {
        "nodes": [
            {
                "id": "startAgentflow_0",
                "data": {"name": "startAgentflow", "label": "Start", "inputs": {}},
            },
            {
                "id": "llmAgentflow_0",
                "data": {
                    "name": "llmAgentflow",
                    "label": "Step",
                    "inputs": {"llmUserMessage": "Loop step"},
                },
            },
            {
                "id": "loopAgentflow_0",
                "data": {
                    "name": "loopAgentflow",
                    "label": "Loop",
                    "inputs": {
                        "loopBackToNode": "llmAgentflow_0",
                        "maxLoopCount": 2,
                    },
                },
            },
            {
                "id": "directReplyAgentflow_0",
                "data": {
                    "name": "directReplyAgentflow",
                    "label": "Done",
                    "inputs": {"directReplyMessage": "Done"},
                },
            },
        ],
        "edges": [
            {"id": "e1", "source": "startAgentflow_0", "target": "llmAgentflow_0"},
            {"id": "e2", "source": "llmAgentflow_0", "target": "loopAgentflow_0"},
            {
                "id": "e3",
                "source": "loopAgentflow_0",
                "target": "directReplyAgentflow_0",
            },
        ],
    }

    graph = parse_flowise_json(loop_flow)
    root = compile_to_adk(graph)

    def _walk(agent: BaseAgent) -> list[BaseAgent]:
        out = [agent]
        for sub in getattr(agent, "sub_agents", []) or []:
            out.extend(_walk(sub))
        return out

    assert any(isinstance(a, LoopAgent) for a in _walk(root))
    result = run_flowise_workflow(loop_flow, "go")
    assert result.final_response == "Done"


def test_cyclic_graph_without_loop_node_terminates_cleanly() -> None:
    cyclic_flow = {
        "nodes": [
            {
                "id": "startAgentflow_0",
                "data": {"name": "startAgentflow", "label": "Start", "inputs": {}},
            },
            {
                "id": "n1",
                "data": {"name": "llmAgentflow", "label": "N1", "inputs": {}},
            },
            {
                "id": "n2",
                "data": {"name": "llmAgentflow", "label": "N2", "inputs": {}},
            },
        ],
        "edges": [
            {"id": "e1", "source": "startAgentflow_0", "target": "n1"},
            {"id": "e2", "source": "n1", "target": "n2"},
            {"id": "e3", "source": "n2", "target": "n1"},
        ],
    }

    result = run_flowise_workflow(cyclic_flow, "cycle")
    assert result.session_state.get("visited_nodes") == ["startAgentflow_0", "n1", "n2"]


def test_empty_question_and_special_characters() -> None:
    res_empty = run_flowise_workflow(SAMPLE_FLOW_PATH, "")
    assert res_empty.session_state.get("priority") == "standard"
    assert res_empty.final_response == "Queued standard request:"

    special_q = 'Order #99-A "urgent"\nline2 🚀 ${{ $flow.state.priority }} [test]'
    res_special = run_flowise_workflow(SAMPLE_FLOW_PATH, special_q)
    assert res_special.session_state.get("order_id") == "99-A"
    assert res_special.session_state.get("priority") == "high"
    assert "🚀" in res_special.final_response
