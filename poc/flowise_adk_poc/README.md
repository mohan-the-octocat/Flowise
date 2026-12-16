# Flowise-to-ADK Proof of Concept (`flowise_adk_poc`)

A runnable Python proof-of-concept that parses Flowise Agentflow v2 JSON workflows, compiles them into native Google ADK (`google-adk`) agent trees (`SequentialAgent`, `LlmAgent`, `LoopAgent`, `BaseAgent`, `FunctionTool`), and executes them end-to-end on the real `google.adk.runners.Runner` + `InMemorySessionService` runtime.

## Setup

```bash
python3 -m venv poc/flowise_adk_poc/.venv
poc/flowise_adk_poc/.venv/bin/pip install -e poc/flowise_adk_poc pytest
```

## Quick Start

```bash
poc/flowise_adk_poc/.venv/bin/python -m flowise_adk_poc.cli \
  --flow poc/flowise_adk_poc/examples/sample_agentflow.json \
  --question "Analyze order #1234"
```

## Architecture

- `parser.py`: `parse_flowise_json()` parses Flowise `flowData` JSON (`nodes`, `edges`), filters out `stickyNoteAgentflow`, validates `startAgentflow`, and builds a `FlowGraph` IR.
- `compiler.py`: `compile_to_adk()` compiles `FlowGraph` into a `google.adk.agents.BaseAgent` tree (`SequentialAgent`, `ConditionRouterAgent`, `LlmAgent`, `LoopAgent`, `ToolOrFunctionAgent` with `FunctionTool`, `DirectReplyAgent`), using `DeterministicLocalLlm` (`BaseLlm` subclass) for deterministic offline execution when no external API key is configured.
- `runtime.py`: `run_flowise_workflow()` runs the compiled ADK workflow via `Runner` and `InMemorySessionService`, returning `WorkflowExecutionResult` with final response, session state, visited agents, and events.
- `cli.py`: CLI entrypoint (`python -m flowise_adk_poc.cli`).
