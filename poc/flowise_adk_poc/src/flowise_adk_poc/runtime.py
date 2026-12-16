"""ADK runtime execution wrapper for compiled Flowise workflows."""

from __future__ import annotations

import asyncio
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

from google.adk.runners import Runner
from google.adk.sessions import InMemorySessionService
from google.genai import types

from .compiler import compile_to_adk
from .parser import parse_flowise_json


@dataclass
class WorkflowExecutionResult:
    """Structured result returned by executing a Flowise workflow on Google ADK."""

    final_response: str
    session_state: dict[str, Any]
    visited_agents: list[str]
    events: list[dict[str, Any]] = field(default_factory=list)
    session_id: str = ""


async def run_flowise_workflow_async(
    flow_json_or_path: str | Path | dict[str, Any],
    question: str,
    *,
    initial_state: dict[str, Any] | None = None,
    user_id: str = "poc_user",
    app_name: str = "flowise_adk_poc",
    use_local_llm: bool = True,
) -> WorkflowExecutionResult:
    """Parse, compile, and execute a Flowise workflow on the Google ADK Runner."""
    flow_graph = parse_flowise_json(flow_json_or_path)
    root_agent = compile_to_adk(flow_graph, use_local_llm=use_local_llm)

    session_service = InMemorySessionService()
    starting_state: dict[str, Any] = {
        "flow_input": question,
        "visited_nodes": [],
        **(initial_state or {}),
    }
    session = await session_service.create_session(
        app_name=app_name,
        user_id=user_id,
        state=starting_state,
    )

    runner = Runner(
        app_name=app_name,
        agent=root_agent,
        session_service=session_service,
    )

    user_message = types.Content(
        role="user",
        parts=[types.Part.from_text(text=question)],
    )

    visited_agents: list[str] = []
    event_records: list[dict[str, Any]] = []
    last_model_text = ""

    async for event in runner.run_async(
        user_id=user_id,
        session_id=session.id,
        new_message=user_message,
    ):
        author = event.author or "unknown"
        if author not in visited_agents:
            visited_agents.append(author)

        text_parts: list[str] = []
        if event.content and event.content.parts:
            for part in event.content.parts:
                if getattr(part, "text", None):
                    text_parts.append(part.text)

        joined_text = "\n".join(text_parts).strip()
        if joined_text and author != "user":
            last_model_text = joined_text

        state_delta = (
            dict(event.actions.state_delta)
            if event.actions and event.actions.state_delta
            else {}
        )
        event_records.append(
            {
                "author": author,
                "text": joined_text,
                "state_delta": state_delta,
            }
        )

    final_session = await session_service.get_session(
        app_name=app_name,
        user_id=user_id,
        session_id=session.id,
    )
    final_state = dict(final_session.state) if final_session else {}
    final_response = str(
        final_state.get("final_response") or last_model_text or ""
    ).strip()

    return WorkflowExecutionResult(
        final_response=final_response,
        session_state=final_state,
        visited_agents=visited_agents,
        events=event_records,
        session_id=session.id,
    )


def run_flowise_workflow(
    flow_json_or_path: str | Path | dict[str, Any],
    question: str,
    *,
    initial_state: dict[str, Any] | None = None,
    user_id: str = "poc_user",
    app_name: str = "flowise_adk_poc",
    use_local_llm: bool = True,
) -> WorkflowExecutionResult:
    """Synchronous entrypoint to run a Flowise workflow on Google ADK."""
    return asyncio.run(
        run_flowise_workflow_async(
            flow_json_or_path,
            question,
            initial_state=initial_state,
            user_id=user_id,
            app_name=app_name,
            use_local_llm=use_local_llm,
        )
    )
