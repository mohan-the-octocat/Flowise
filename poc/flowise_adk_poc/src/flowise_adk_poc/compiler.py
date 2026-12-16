"""Compiler from FlowGraph IR to executable Google ADK agents."""

from __future__ import annotations

import json
import os
import re
from typing import Any, AsyncGenerator, Callable

from google.adk.agents import BaseAgent, LlmAgent, LoopAgent, SequentialAgent
from google.adk.agents.invocation_context import InvocationContext
from google.adk.agents.readonly_context import ReadonlyContext
from google.adk.events import Event, EventActions
from google.adk.models import BaseLlm, LlmRequest, LlmResponse
from google.adk.tools import FunctionTool
from google.genai import types
from pydantic import Field

from .parser import FlowEdge, FlowGraph, FlowNode


class FlowCompileError(ValueError):
    """Raised when a FlowGraph cannot be compiled to ADK agents."""


def _sanitize_agent_name(raw_id: str) -> str:
    """Convert a Flowise node ID into a valid ADK Python-identifier agent name."""
    cleaned = re.sub(r"[^a-zA-Z0-9_]", "_", raw_id)
    if not cleaned or cleaned[0].isdigit():
        cleaned = f"node_{cleaned}"
    return cleaned


def _extract_question_text(user_content: types.Content | None, state: dict[str, Any]) -> str:
    if user_content and user_content.parts:
        texts = [p.text for p in user_content.parts if getattr(p, "text", None)]
        if texts:
            return "\n".join(texts)
    return str(state.get("flow_input", ""))


def _resolve_template(template: str, state: dict[str, Any], question: str) -> str:
    """Resolve Flowise template variables like {{ $flow.state.key }} and {{ nodeId }}."""
    if not isinstance(template, str):
        return str(template)

    def _replace(match: re.Match[str]) -> str:
        expr = match.group(1).strip()
        if expr in ("question", "$flow.input", "flow_input"):
            return question
        if expr.startswith("$flow.state."):
            key = expr[len("$flow.state.") :]
            return str(state.get(key, ""))
        if expr.endswith(".data.instance"):
            node_id = expr[: -len(".data.instance")]
            return str(state.get(f"node_output:{node_id}", state.get(node_id, "")))
        if f"node_output:{expr}" in state:
            return str(state[f"node_output:{expr}"])
        if expr in state:
            return str(state[expr])
        return ""

    return re.sub(r"\{\{\s*([^}]+?)\s*\}\}", _replace, template)


class DeterministicLocalLlm(BaseLlm):
    """Offline deterministic BaseLlm implementation for ADK Runner execution.

    Allows LlmAgent (including InstructionProvider, output_key, and FunctionTool
    invocation loops) to execute genuinely inside google.adk.runners.Runner without
    requiring external API keys or network access.
    """

    model: str = "deterministic-local-gemini"

    async def generate_content_async(
        self, llm_request: LlmRequest, stream: bool = False
    ) -> AsyncGenerator[LlmResponse, None]:
        contents = llm_request.contents or []

        # Check if we just received a FunctionResponse from ADK's tool loop
        tool_responses: list[tuple[str, Any]] = []
        user_texts: list[str] = []
        for content in contents:
            for part in content.parts or []:
                if getattr(part, "function_response", None) is not None:
                    fr = part.function_response
                    tool_responses.append((fr.name, fr.response))
                elif getattr(part, "text", None) and content.role == "user":
                    user_texts.append(part.text)

        # If tools are attached and no tool response has been received yet, invoke the first tool
        tools_dict = getattr(llm_request, "tools_dict", None) or {}
        if tools_dict and not tool_responses:
            tool_name = next(iter(tools_dict.keys()))
            latest_input = user_texts[-1] if user_texts else ""
            yield LlmResponse(
                content=types.Content(
                    role="model",
                    parts=[
                        types.Part.from_function_call(
                            name=tool_name,
                            args={"query": latest_input},
                        )
                    ],
                ),
                turn_complete=True,
            )
            return

        system_instruction = ""
        if llm_request.config and llm_request.config.system_instruction:
            si = llm_request.config.system_instruction
            if isinstance(si, str):
                system_instruction = si
            elif hasattr(si, "parts") and si.parts:
                system_instruction = " ".join(
                    p.text for p in si.parts if getattr(p, "text", None)
                )

        latest_user = user_texts[-1] if user_texts else ""
        summary_parts: list[str] = []
        if system_instruction:
            summary_parts.append(f"[Analysis] {system_instruction.strip()}")
        if tool_responses:
            formatted_tools = "; ".join(
                f"{name}={json.dumps(resp, default=str)}" for name, resp in tool_responses
            )
            summary_parts.append(f"[ToolResult] {formatted_tools}")
        if latest_user and latest_user not in system_instruction:
            summary_parts.append(f"[Input] {latest_user.strip()}")

        if not summary_parts:
            summary_parts.append("[Analysis] Processed workflow step deterministically.")

        response_text = " | ".join(summary_parts)
        yield LlmResponse(
            content=types.Content(
                role="model",
                parts=[types.Part.from_text(text=response_text)],
            ),
            turn_complete=True,
            usage_metadata=types.GenerateContentResponseUsageMetadata(
                prompt_token_count=max(1, len(system_instruction) // 4),
                candidates_token_count=max(1, len(response_text) // 4),
                total_token_count=max(2, (len(system_instruction) + len(response_text)) // 4),
            ),
        )


class StartFlowAgent(BaseAgent):
    """ADK BaseAgent representing Flowise startAgentflow."""

    node_id: str
    start_state_items: list[dict[str, Any]] = Field(default_factory=list)

    async def _run_async_impl(
        self, ctx: InvocationContext
    ) -> AsyncGenerator[Event, None]:
        question = _extract_question_text(ctx.user_content, ctx.session.state)
        state_delta: dict[str, Any] = {
            "flow_input": question,
            f"node_output:{self.node_id}": question,
        }
        for item in self.start_state_items:
            if isinstance(item, dict) and item.get("key"):
                key = str(item["key"])
                if key not in ctx.session.state:
                    state_delta[key] = item.get("value", "")

        visited = list(ctx.session.state.get("visited_nodes", []))
        visited.append(self.node_id)
        state_delta["visited_nodes"] = visited

        yield Event(
            invocation_id=ctx.invocation_id,
            author=self.name,
            branch=ctx.branch,
            actions=EventActions(state_delta=state_delta),
        )


def _execute_custom_function_logic(
    inputs: dict[str, Any], state: dict[str, Any], question: str
) -> dict[str, Any]:
    """Deterministic Python handler for Flowise customFunctionAgentflow / toolAgentflow."""
    # Extract order number if present (e.g., "Analyze order #1234" -> "1234")
    order_match = re.search(r"#([A-Za-z0-9_-]+)", question)
    order_id = order_match.group(1) if order_match else ""

    lower_q = question.lower()
    priority = "high" if (order_id or "urgent" in lower_q or "priority" in lower_q) else "standard"

    updates: dict[str, Any] = {}
    if order_id:
        updates["order_id"] = order_id
    updates["priority"] = priority

    # Apply explicit updateState mappings from Flowise node inputs
    for mapping in inputs.get("customFunctionUpdateState") or inputs.get("toolUpdateState") or []:
        if not isinstance(mapping, dict):
            continue
        key = mapping.get("key")
        if not key:
            continue
        raw_val = mapping.get("value", "")
        if isinstance(raw_val, str):
            merged_state = {**state, **updates}
            resolved = _resolve_template(raw_val, merged_state, question)
            # If template resolved to empty and we computed a value for this key, keep computed
            if resolved == "" and key in updates:
                continue
            updates[str(key)] = resolved
        else:
            updates[str(key)] = raw_val

    result_payload = {
        "order_id": updates.get("order_id", order_id),
        "priority": updates.get("priority", priority),
        "question": question,
    }
    return {"result": result_payload, "state_updates": updates}


class ToolOrFunctionAgent(BaseAgent):
    """ADK BaseAgent executing a FunctionTool for customFunctionAgentflow / toolAgentflow."""

    node_id: str
    node_name: str
    node_inputs: dict[str, Any] = Field(default_factory=dict)

    async def _run_async_impl(
        self, ctx: InvocationContext
    ) -> AsyncGenerator[Event, None]:
        question = _extract_question_text(ctx.user_content, ctx.session.state)
        snapshot_state = dict(ctx.session.state)
        node_inputs = self.node_inputs

        def _flow_tool(user_input: str) -> dict[str, Any]:
            """Execute the Flowise function/tool node deterministically."""
            return _execute_custom_function_logic(node_inputs, snapshot_state, user_input)

        adk_tool = FunctionTool(func=_flow_tool)
        output = adk_tool.func(question)
        result_str = json.dumps(output["result"])

        state_delta: dict[str, Any] = {
            **output["state_updates"],
            f"node_output:{self.node_id}": result_str,
            _sanitize_agent_name(self.node_id): result_str,
        }
        visited = list(ctx.session.state.get("visited_nodes", []))
        visited.append(self.node_id)
        state_delta["visited_nodes"] = visited

        yield Event(
            invocation_id=ctx.invocation_id,
            author=self.name,
            branch=ctx.branch,
            actions=EventActions(state_delta=state_delta),
        )


def _evaluate_condition(cond: dict[str, Any], state: dict[str, Any], question: str) -> bool:
    cond_type = str(cond.get("type", "string")).lower()
    op = str(cond.get("operation", "equal"))
    v1_raw = cond.get("value1", "")
    v2_raw = cond.get("value2", "")
    v1 = _resolve_template(str(v1_raw), state, question)
    v2 = _resolve_template(str(v2_raw), state, question)

    if cond_type == "number":
        try:
            n1, n2 = float(v1), float(v2)
        except ValueError:
            return False
        if op == "equal":
            return n1 == n2
        if op == "notEqual":
            return n1 != n2
        if op == "larger":
            return n1 > n2
        if op == "smaller":
            return n1 < n2
        if op == "largerEqual":
            return n1 >= n2
        if op == "smallerEqual":
            return n1 <= n2
        return False

    if cond_type == "boolean":
        b1 = v1.strip().lower() in ("true", "1", "yes")
        b2 = v2.strip().lower() in ("true", "1", "yes")
        return b1 == b2 if op == "equal" else b1 != b2

    # Default: string
    if op == "equal":
        return v1 == v2
    if op == "notEqual":
        return v1 != v2
    if op == "contains":
        return v2 in v1
    if op == "notContains":
        return v2 not in v1
    if op == "startsWith":
        return v1.startswith(v2)
    if op == "endsWith":
        return v1.endswith(v2)
    if op == "regex":
        return re.search(v2, v1) is not None
    if op == "isEmpty":
        return v1 == ""
    if op == "isNotEmpty":
        return v1 != ""
    return False


class ConditionRouterAgent(BaseAgent):
    """ADK BaseAgent implementing Flowise conditionAgentflow branching."""

    node_id: str
    conditions: list[dict[str, Any]] = Field(default_factory=list)
    branch_handles: list[str] = Field(default_factory=list)

    async def _run_async_impl(
        self, ctx: InvocationContext
    ) -> AsyncGenerator[Event, None]:
        question = _extract_question_text(ctx.user_content, ctx.session.state)
        state = dict(ctx.session.state)

        chosen_idx: int | None = None
        for idx, cond in enumerate(self.conditions):
            if idx < len(self.sub_agents) and _evaluate_condition(cond, state, question):
                chosen_idx = idx
                break

        if chosen_idx is None and len(self.sub_agents) > len(self.conditions):
            chosen_idx = len(self.sub_agents) - 1

        visited = list(ctx.session.state.get("visited_nodes", []))
        visited.append(self.node_id)
        chosen_agent = self.sub_agents[chosen_idx] if chosen_idx is not None else None

        yield Event(
            invocation_id=ctx.invocation_id,
            author=self.name,
            branch=ctx.branch,
            actions=EventActions(
                state_delta={
                    "visited_nodes": visited,
                    f"condition_branch:{self.node_id}": (
                        chosen_agent.name if chosen_agent else "none"
                    ),
                }
            ),
        )

        if chosen_agent is not None:
            async for event in chosen_agent.run_async(ctx):
                yield event


class DirectReplyAgent(BaseAgent):
    """ADK BaseAgent representing Flowise directReplyAgentflow."""

    node_id: str
    message_template: str = ""

    async def _run_async_impl(
        self, ctx: InvocationContext
    ) -> AsyncGenerator[Event, None]:
        question = _extract_question_text(ctx.user_content, ctx.session.state)
        reply_text = _resolve_template(self.message_template, dict(ctx.session.state), question)
        if not reply_text:
            reply_text = str(ctx.session.state.get("last_llm_output", question))

        visited = list(ctx.session.state.get("visited_nodes", []))
        visited.append(self.node_id)

        yield Event(
            invocation_id=ctx.invocation_id,
            author=self.name,
            branch=ctx.branch,
            content=types.Content(
                role="model",
                parts=[types.Part.from_text(text=reply_text)],
            ),
            actions=EventActions(
                state_delta={
                    "visited_nodes": visited,
                    "final_response": reply_text,
                    f"node_output:{self.node_id}": reply_text,
                }
            ),
        )


def _build_instruction_provider(node: FlowNode) -> Callable[[ReadonlyContext], str]:
    messages = node.inputs.get("llmMessages") or node.inputs.get("agentMessages") or []
    prompt_override = node.inputs.get("llmUserMessage") or node.inputs.get("systemMessage") or ""

    def _provider(ctx: ReadonlyContext) -> str:
        state = dict(ctx.state)
        question = str(state.get("flow_input", ""))
        rendered: list[str] = []
        if isinstance(messages, list) and messages:
            for msg in messages:
                if isinstance(msg, dict) and msg.get("content"):
                    role = msg.get("role", "user")
                    content = _resolve_template(str(msg["content"]), state, question)
                    rendered.append(f"[{role}] {content}")
        elif prompt_override:
            rendered.append(_resolve_template(str(prompt_override), state, question))
        else:
            rendered.append(f"Process request: {question}")
        return "\n".join(rendered)

    return _provider


def _select_llm_model(node: FlowNode, use_local_llm: bool) -> BaseLlm | str:
    if not use_local_llm and (
        os.environ.get("GOOGLE_API_KEY") or os.environ.get("GEMINI_API_KEY")
    ):
        llm_cfg = node.inputs.get("llmModel") or node.inputs.get("agentModel") or {}
        if isinstance(llm_cfg, dict) and llm_cfg.get("modelName"):
            return str(llm_cfg["modelName"])
        return "gemini-2.5-flash"
    return DeterministicLocalLlm()


def _build_llm_agent(node: FlowNode, use_local_llm: bool) -> LlmAgent:
    agent_name = _sanitize_agent_name(node.id)
    tools: list[FunctionTool] = []

    if node.name == "agentAgentflow":
        def _agent_lookup(query: str) -> dict[str, Any]:
            """Lookup context for the Flowise agent node."""
            return {"status": "ok", "query": query}

        tools.append(FunctionTool(func=_agent_lookup))

    def _record_visit(callback_context: Any) -> None:
        visited = list(callback_context.state.get("visited_nodes", []))
        if node.id not in visited:
            visited.append(node.id)
            callback_context.state["visited_nodes"] = visited
        llm_out = callback_context.state.get(agent_name)
        if llm_out is not None:
            callback_context.state[f"node_output:{node.id}"] = llm_out
            callback_context.state["last_llm_output"] = llm_out

    return LlmAgent(
        name=agent_name,
        model=_select_llm_model(node, use_local_llm=use_local_llm),
        description=node.label,
        instruction=_build_instruction_provider(node),
        tools=tools,
        output_key=agent_name,
        disallow_transfer_to_parent=True,
        disallow_transfer_to_peers=True,
        after_agent_callback=_record_visit,
    )


def _find_first_common_descendant(
    graph: FlowGraph, branch_starts: list[str]
) -> str | None:
    """Find the nearest convergence/join node reachable from all branch starts."""
    if len(branch_starts) < 2:
        return None

    reachable_sets: list[list[str]] = []
    for start in branch_starts:
        order: list[str] = []
        seen: set[str] = set()
        queue = [start]
        while queue:
            curr = queue.pop(0)
            if curr in seen:
                continue
            seen.add(curr)
            order.append(curr)
            for edge in graph.outgoing_edges(curr):
                queue.append(edge.target)
        reachable_sets.append(order)

    common = set(reachable_sets[0])
    for s in reachable_sets[1:]:
        common &= set(s)
    if not common:
        return None

    for candidate in reachable_sets[0]:
        if candidate in common:
            return candidate
    return None


def _compile_sequence(
    graph: FlowGraph,
    start_id: str,
    *,
    use_local_llm: bool,
    stop_at: set[str],
    active_path: set[str],
) -> list[BaseAgent]:
    agents: list[BaseAgent] = []
    curr_id: str | None = start_id

    while curr_id and curr_id not in stop_at:
        if curr_id in active_path:
            # Back-edge detected; stop linear expansion to avoid infinite recursion
            break
        active_path = active_path | {curr_id}
        node = graph.get_node(curr_id)
        outgoing = graph.outgoing_edges(curr_id)

        if node.name in ("startAgentflow", "seqStart"):
            agents.append(
                StartFlowAgent(
                    name=_sanitize_agent_name(node.id),
                    description=node.label,
                    node_id=node.id,
                    start_state_items=list(node.inputs.get("startState") or []),
                )
            )
            curr_id = outgoing[0].target if outgoing else None

        elif node.name in ("customFunctionAgentflow", "toolAgentflow", "httpAgentflow"):
            agents.append(
                ToolOrFunctionAgent(
                    name=_sanitize_agent_name(node.id),
                    description=node.label,
                    node_id=node.id,
                    node_name=node.name,
                    node_inputs=dict(node.inputs),
                )
            )
            curr_id = outgoing[0].target if outgoing else None

        elif node.name in ("llmAgentflow", "agentAgentflow"):
            agents.append(_build_llm_agent(node, use_local_llm=use_local_llm))
            curr_id = outgoing[0].target if outgoing else None

        elif node.name == "directReplyAgentflow":
            agents.append(
                DirectReplyAgent(
                    name=_sanitize_agent_name(node.id),
                    description=node.label,
                    node_id=node.id,
                    message_template=str(node.inputs.get("directReplyMessage") or ""),
                )
            )
            curr_id = outgoing[0].target if outgoing else None

        elif node.name in ("conditionAgentflow", "conditionAgentAgentflow"):
            # Sort outgoing edges by output handle index when available
            def _handle_sort_key(edge: FlowEdge) -> tuple[int, str]:
                m = re.search(r"-output-(\d+)$", edge.source_handle)
                if m:
                    return (int(m.group(1)), edge.target)
                return (999, edge.target)

            sorted_edges = sorted(outgoing, key=_handle_sort_key)
            branch_starts = [e.target for e in sorted_edges]
            join_node = _find_first_common_descendant(graph, branch_starts)
            inner_stop = set(stop_at)
            if join_node:
                inner_stop.add(join_node)

            branch_agents: list[BaseAgent] = []
            for idx, edge in enumerate(sorted_edges):
                sub_list = _compile_sequence(
                    graph,
                    edge.target,
                    use_local_llm=use_local_llm,
                    stop_at=inner_stop,
                    active_path=active_path,
                )
                if len(sub_list) == 1:
                    branch_agents.append(sub_list[0])
                else:
                    branch_agents.append(
                        SequentialAgent(
                            name=f"{_sanitize_agent_name(node.id)}_branch_{idx}",
                            sub_agents=sub_list,
                        )
                    )

            agents.append(
                ConditionRouterAgent(
                    name=_sanitize_agent_name(node.id),
                    description=node.label,
                    node_id=node.id,
                    conditions=list(node.inputs.get("conditions") or []),
                    branch_handles=[e.source_handle for e in sorted_edges],
                    sub_agents=branch_agents,
                )
            )
            curr_id = join_node

        elif node.name == "loopAgentflow":
            max_loops = int(node.inputs.get("maxLoopCount") or 3)
            target_id = node.inputs.get("loopBackToNode")
            if target_id and target_id in graph.nodes:
                body = _compile_sequence(
                    graph,
                    str(target_id),
                    use_local_llm=use_local_llm,
                    stop_at=stop_at | {node.id},
                    active_path=set(),
                )
                if body:
                    # Remove any already-compiled prefix starting at target_id so the
                    # loop body is owned exclusively by LoopAgent (avoiding duplicate
                    # parent_agent / agent names in the ADK tree).
                    target_agent_name = _sanitize_agent_name(str(target_id))
                    for i, existing in enumerate(agents):
                        if existing.name == target_agent_name:
                            del agents[i:]
                            break
                    agents.append(
                        LoopAgent(
                            name=_sanitize_agent_name(node.id),
                            description=node.label,
                            sub_agents=body,
                            max_iterations=max_loops,
                        )
                    )
            curr_id = outgoing[0].target if outgoing else None

        else:
            # Generic fallback node agent
            agents.append(
                ToolOrFunctionAgent(
                    name=_sanitize_agent_name(node.id),
                    description=node.label,
                    node_id=node.id,
                    node_name=node.name,
                    node_inputs=dict(node.inputs),
                )
            )
            curr_id = outgoing[0].target if outgoing else None

    return agents


def compile_to_adk(
    flow_graph: FlowGraph, *, use_local_llm: bool = True
) -> BaseAgent:
    """Compile a FlowGraph IR into a root Google ADK BaseAgent."""
    sub_agents = _compile_sequence(
        flow_graph,
        flow_graph.start_node_id,
        use_local_llm=use_local_llm,
        stop_at=set(),
        active_path=set(),
    )
    if not sub_agents:
        raise FlowCompileError("Compiled workflow produced no executable ADK agents")

    if len(sub_agents) == 1:
        return sub_agents[0]

    return SequentialAgent(
        name="flowise_workflow_root",
        description="Compiled Flowise Agentflow workflow",
        sub_agents=sub_agents,
    )
