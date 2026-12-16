"""CLI entrypoint for running Flowise Agentflow JSON on Google ADK."""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

from .parser import FlowParseError
from .runtime import run_flowise_workflow


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        prog="flowise-adk",
        description="Execute a Flowise Agentflow JSON workflow on Python Google ADK.",
    )
    parser.add_argument(
        "--flow",
        required=True,
        help="Path to the Flowise Agentflow JSON file.",
    )
    parser.add_argument(
        "--question",
        required=True,
        help="User question or input prompt for the workflow.",
    )
    parser.add_argument(
        "--json",
        action="store_true",
        help="Print structured JSON output instead of human-readable summary.",
    )
    args = parser.parse_args(argv)

    try:
        result = run_flowise_workflow(Path(args.flow), args.question)
    except FlowParseError as exc:
        print(f"Error parsing Flowise workflow: {exc}", file=sys.stderr)
        return 1
    except Exception as exc:  # pragma: no cover - defensive CLI error reporting
        print(f"Workflow execution failed: {exc}", file=sys.stderr)
        return 1

    if args.json:
        print(
            json.dumps(
                {
                    "session_id": result.session_id,
                    "visited_agents": result.visited_agents,
                    "final_response": result.final_response,
                    "session_state": result.session_state,
                    "event_count": len(result.events),
                },
                indent=2,
                default=str,
            )
        )
    else:
        print(f"Session ID: {result.session_id}")
        print(f"Visited Agents: {' -> '.join(result.visited_agents)}")
        print(f"Visited Nodes: {' -> '.join(result.session_state.get('visited_nodes', []))}")
        print(f"Order ID: {result.session_state.get('order_id', '')}")
        print(f"Priority: {result.session_state.get('priority', '')}")
        print(f"Final Response: {result.final_response}")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
