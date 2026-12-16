# Porting the Flowise Workflow Engine to Python ADK: Architectural Design & Mapping

## 1. Executive Summary

Flowise is a visual LLM workflow orchestration platform whose runtime executes serialized React Flow graphs (`IChatFlow.flowData`) across four distinct workflow paradigms (`CHATFLOW`, `MULTIAGENT`, `AGENTFLOW`, and `ASSISTANT`) backed by 25 component node directories (26 distinct `this.category` values) in `packages/components/nodes/`.

Porting Flowise to **Google's Agent Development Kit (ADK)** in Python means replacing Flowise's Node.js/TypeScript LangChain + LangGraph + custom queue execution engines with a unified **compiler + runtime** architecture:

1. **Parser & Intermediate Representation (IR)**: Deserialize `IChatFlow.flowData` (`IReactFlowObject` JSON) into a typed directed graph (`FlowGraph`), resolving node parameters, anchor/handle wiring, `parentNode` sub-graph scoping, and `{{...}}` variable/state templates.
2. **ADK Compiler**: Compile the `FlowGraph` IR into a composable Python ADK agent tree (`LlmAgent`, `SequentialAgent`, `ParallelAgent`, `LoopAgent`, custom `BaseAgent` routers/executors, and `FunctionTool` / `MCPToolset` bindings).
3. **ADK Runtime Execution**: Execute the compiled agent tree inside `google.adk.runners.Runner`, which manages `InvocationContext`, `Session` & `State` (`EventActions.state_delta`), `Event` streaming, tool invocation loops, callbacks, and artifact persistence.
4. **A2A & Google-Centric Cloud Native Stack**: Expose workflows and sub-agents over the **Agent-to-Agent (A2A)** protocol (`to_a2a()`, `RemoteA2aAgent`, `AgentCard`) and bind Google Cloud managed services (Vertex AI Gemini, `VertexAiSessionService`, `VertexAiMemoryBankService`, `VertexAiRagMemoryService`, `GcsArtifactService`, Model Armor callbacks, Cloud Trace, Cloud Run, and Vertex AI Agent Engine).

```
┌──────────────────────────────────────────────────────────────────────────────┐
│                       Flowise Visual Studio / JSON Export                    │
│   IChatFlow { id, name, type: CHATFLOW|MULTIAGENT|AGENTFLOW|ASSISTANT,       │
│               flowData: JSON(IReactFlowObject { nodes, edges, viewport }) }  │
└───────────────────────────────────────┬──────────────────────────────────────┘
                                        │
                                        ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│                        1. Parser & Workflow IR (Python)                      │
│  • Strip stickyNote / stickyNoteAgentflow                                    │
│  • Build adjacency graph & in-degree (nodeDependencies) + reversedGraph      │
│  • Extract parentNode subflows (Iteration) & conditional edge handles        │
│  • Parse {{nodeId.data.instance}}, {{$flow.state.*}}, {{$vars.*}}, {{question}}│
└───────────────────────────────────────┬──────────────────────────────────────┘
                                        │
                                        ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│                         2. Flowise-to-ADK Compiler                           │
│  • CHATFLOW       -> Deterministic/DAG SequentialAgent + LlmAgent + Tools    │
│  • MULTIAGENT     -> Coordinator LlmAgent + sub_agents / AgentTool           │
│  • SEQ AGENTS     -> SequentialAgent / LoopAgent / BaseAgent router          │
│  • AGENTFLOW v2   -> Root Sequential/Loop/BaseAgent + custom FlowNodes       │
│  • ASSISTANT      -> LlmAgent + VertexAiRagMemoryService / FunctionTool      │
└───────────────────────────────────────┬──────────────────────────────────────┘
                                        │
                                        ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│                       3. Python ADK Runtime (google-adk)                     │
│  Runner.run_async() ──▶ InvocationContext ──▶ Event Stream (SSE / Bidi)      │
│    ├── SessionService  (InMemorySessionService / VertexAiSessionService)     │
│    ├── MemoryService   (VertexAiMemoryBankService / VertexAiRagMemoryService)│
│    ├── ArtifactService (InMemoryArtifactService / GcsArtifactService)        │
│    ├── Tools           (FunctionTool / MCPToolset / AgentTool)               │
│    └── Interop         (to_a2a() / RemoteA2aAgent over A2A Protocol)         │
└──────────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Flowise Workflow JSON Schema & Parsing

### 2.1 Grounded Flowise Schema (`packages/server/src/Interface.ts` & `packages/components/src/Interface.ts`)

Every Flowise workflow is stored as an `IChatFlow` entity (`packages/server/src/Interface.ts`) with `type?: ChatflowType` (`'CHATFLOW' | 'MULTIAGENT' | 'ASSISTANT' | 'AGENTFLOW'`) and `flowData: string`. Parsing `flowData` yields `IReactFlowObject`:

| Field | Type | Purpose in Flowise Engine |
|---|---|---|
| `nodes` | `IReactFlowNode[]` | Canvas nodes; each has `id`, `type`, `position`, optional `parentNode` (used by `iterationAgentflow` subflows) and `extent`, plus `data: INodeData`. |
| `nodes[i].data` | `INodeData` | Extends `INodeProperties` (`name`, `label`, `category`, `version`, `baseClasses`) with `id`, `inputs: ICommonObject`, `outputs: ICommonObject`, `inputAnchors: INodeParams[]`, `inputParams: INodeParams[]`, `outputAnchors: INodeParams[]`, and `credential?: string`. |
| `edges` | `IReactFlowEdge[]` | Directed connections with `id`, `source`, `sourceHandle`, `target`, `targetHandle`, `type`, and `data: { label }`. `sourceHandle` encodes conditional branch indices (e.g., `conditionAgentflow_0-output-0-...`). |
| `viewport` | `{ x, y, zoom }` | UI canvas state (ignored by runtime execution). |

### 2.2 Graph Construction & Variable Resolution

In `packages/server/src/utils/index.ts`, Flowise constructs execution graphs using:
- `constructGraphs(reactFlowNodes, reactFlowEdges, options?)`: Produces `graph: INodeDirectedGraph` (`Record<string, string[]>`) and `nodeDependencies: INodeDependencies` (`Record<string, number>` in-degree counts). Passing `{ isReversed: true }` builds the reverse dependency graph.
- `getStartingNode(nodeDependencies)` / `getStartingNodes(graph, endNodeId)`: Identifies zero-in-degree roots and computes `depthQueue: IDepthQueue` via BFS.
- `getEndingNodes(nodeDependencies, graph, allNodes)`: Identifies sink nodes and validates that ending nodes have `outputs.output === 'EndingNode'` or belong to `'Chains'`, `'Agents'`, `'Engine'`, `'Multi Agents'`, or `'Sequential Agents'`.
- `resolveVariables(...)` (`packages/server/src/utils/index.ts` and `packages/server/src/utils/buildAgentflow.ts`): Resolves Mustache-style `{{...}}` expressions inside `node.data.inputs`:
  - `{{question}}` (`QUESTION_VAR_PREFIX`) -> incoming user prompt
  - `{{chat_history}}` (`CHAT_HISTORY_VAR_PREFIX`) -> formatted session history
  - `{{file_attachment}}` (`FILE_ATTACHMENT_PREFIX`) -> uploaded file content
  - `{{current_date_time}}` (`CURRENT_DATE_TIME_VAR_PREFIX`) -> current timestamp
  - `{{loop_count}}` (`LOOP_COUNT_VAR_PREFIX`) -> iteration/loop counter
  - `{{runtime_messages_length}}` (`RUNTIME_MESSAGES_LENGTH_VAR_PREFIX`) -> message count
  - `{{nodeId.data.instance}}` -> upstream node output (in `CHATFLOW`)
  - `{{ $flow.state.<key> }}`, `{{ $vars.<key> }}`, `{{ $form.<key> }}`, `{{ <nodeId> }}` -> Agentflow v2 runtime state, workspace variables, form inputs, and upstream node outputs.

### 2.3 Compiling Flowise JSON to Python ADK IR

A Python compiler transforms `IReactFlowObject` into a `FlowGraph` IR before emitting ADK agents:

1. **Filter non-executable nodes**: Drop `stickyNote` (`Utilities`) and `stickyNoteAgentflow` (`Agent Flows`), matching `executeAgentFlow` (`packages/server/src/utils/buildAgentflow.ts:1593`).
2. **Partition sub-graphs**: Group nodes where `parentNode` is set under their parent `iterationAgentflow` container.
3. **Classify edges**: Separate data-dependency edges (`CHATFLOW` anchor wiring like `chatGoogleGenerativeAI` -> `llmChain`) from control-flow edges (`AGENTFLOW` v2 / `Sequential Agents`, where `sourceHandle` encodes branch conditions).
4. **Normalize templates**: Rewrite Flowise `{{ $flow.state.foo }}` / `{{foo}}` placeholders into ADK `LlmAgent` instruction templates (`{foo}` or `{app:foo}` / `{user:foo}` / `{temp:foo}` state injection) or Python `ctx.session.state` lookups.

---

## 3. End-to-End Execution on the Python ADK Runtime

In Flowise, execution is driven by `executeFlow()` (`packages/server/src/utils/buildChatflow.ts:301`), which dispatches to `buildFlow()`, `buildAgentGraph()`, or `executeAgentFlow()`. In Python ADK, **all** workflow types execute on a single unified runtime loop: `google.adk.runners.Runner`.

### 3.1 Core ADK Runtime Primitives

| ADK Construct | Role in Runtime | Flowise Counterpart |
|---|---|---|
| `Runner` | Orchestrates `run_async(user_id, session_id, new_message)` event loop, invokes root agent, commits `EventActions`, yields `Event`s. | `executeFlow()` / `executeAgentFlow()` main loop |
| `InvocationContext` | Per-invocation context passed to every `BaseAgent._run_async_impl(ctx)` containing `session`, `agent`, `user_content`, `artifact_service`, `memory_service`, `run_config`. | `options` + `IFlowConfig` + `IAgentFlowRuntime` |
| `Session` & `State` | Durable conversation thread (`id`, `app_name`, `user_id`, `events`, `state: dict`). Supports scoped prefixes: `user:`, `app:`, `temp:`. | `ChatMessage` + `Execution` + `agentflowRuntime.state` (`$flow.state`) |
| `Event` & `EventActions` | Immutable record of agent output, tool calls/responses, and state mutations (`state_delta`, `artifact_delta`, `transfer_to_agent`, `escalate`). | `IAgentflowExecutedData` + `sseStreamer` events |
| `BaseAgent` | Abstract base for custom deterministic or control-flow agents (`_run_async_impl`). | Custom node execution (`CustomFunction`, `HTTP`, `Condition`, `DirectReply`) |
| `LlmAgent` | Reasoning agent backed by `model` (Gemini / `BaseLlm`), `instruction`, `tools`, `sub_agents`, `output_key`, `output_schema`, `before_*/after_*` callbacks. | `llmAgentflow`, `agentAgentflow`, `ToolAgent`, `LLMChain`, `Supervisor`, `Worker` |
| `SequentialAgent` | Executes `sub_agents` in order, sharing `ctx.session.state`. | Linear chains & sequential pipelines |
| `ParallelAgent` | Executes `sub_agents` concurrently with isolated branch contexts merging into shared session state. | Fan-out branches before `waitingNodes` join barrier |
| `LoopAgent` | Repeats `sub_agents` up to `max_iterations` or until an agent emits `EventActions(escalate=True)`. | `loopAgentflow`, `iterationAgentflow`, `Loop` (`Sequential Agents`) |
| `FunctionTool` / `AgentTool` | Wraps Python functions or child agents as callable LLM tools. | `CustomTool`, `ChatflowTool`, `AgentAsTool`, `toolAgentflow` |

### 3.2 Execution Lifecycle & Streaming

1. **Session Initialization**: `SessionService.get_session()` / `create_session()` loads persisted `Session.state` (replacing Flowise's `Execution` table lookup for `startPersistState`).
2. **Input Injection**: User message (`types.Content`) and optional form/webhook payloads are written into `Session.state` (e.g., `question`, `form`, `webhook`).
3. **Event Loop**: `Runner.run_async()` invokes `root_agent.run_async(ctx)`.
   - Each `LlmAgent` resolves `{state_key}` placeholders in `instruction`, calls the LLM, executes `FunctionTool` / `MCPToolset` calls in a tool-use loop, and writes its result to `output_key` via `EventActions(state_delta={output_key: text})`.
   - Each `BaseAgent` (e.g., `Condition`, `CustomFunction`, `HTTP`, `DirectReply`) reads `ctx.session.state`, performs deterministic logic, and yields `Event(author=self.name, actions=EventActions(state_delta=...))`.
   - Workflow agents (`SequentialAgent`, `ParallelAgent`, `LoopAgent`) compose these steps without LLM overhead.
4. **Streaming**: `RunConfig(streaming_mode=StreamingMode.SSE)` streams partial `Event` chunks directly to clients, replacing Flowise's `sseStreamer.streamTokenEvent` / `streamNextAgentEvent`.
5. **Callbacks**: `before_agent_callback`, `after_agent_callback`, `before_model_callback`, `after_model_callback`, `before_tool_callback`, and `after_tool_callback` replace Flowise's `AnalyticHandler` (LangFuse/LangSmith), `Moderation` checks, and `ConsoleCallbackHandler`.

---

## 4. Mapping All 4 Flowise Workflow Types

In `packages/server/src/Interface.ts`, `ChatflowType` defines four top-level types: `'CHATFLOW' | 'MULTIAGENT' | 'ASSISTANT' | 'AGENTFLOW'`, with `buildAgentGraph.ts` handling both `Multi Agents` and `Sequential Agents`.

### 4.1 `CHATFLOW` (`buildChatflow.ts` -> `buildFlow()` in `packages/server/src/utils/index.ts`)
- **Flowise Semantics**: A dependency-injection DAG. Nodes are **components** (LLM, Prompt, Memory, VectorStore, Retriever, Tools) wired into an ending `Chain`, `Agent`, or `Engine` node. `buildFlow()` traverses from `startingNodeIds` using `nodeQueue` and `maxLoop = 3`, calling `nodeInstance.init()` to instantiate LangChain objects, then runs the ending node.
- **ADK Mapping**: `CHATFLOW` compiles into **configuration + single/composite `LlmAgent`** (not one agent per component node!):
  - `Chat Models` / `LLMs` -> `LlmAgent.model`
  - `Prompts` -> `LlmAgent.instruction`
  - `Memory` -> `Runner.session_service` / `memory_service`
  - `Tools` -> `LlmAgent.tools`
  - `Output Parsers` -> `LlmAgent.output_schema` (Pydantic `BaseModel`)
  - `Document Loaders` + `Text Splitters` + `Embeddings` + `Vector Stores` + `Retrievers` -> RAG ingestion pipeline + `FunctionTool` / `VertexAiRagMemoryService`
  - `Chains` (e.g., `MultiPromptChain`, `RetrievalQAChain`) -> `SequentialAgent` or `LlmAgent` with retrieval tool.

### 4.2 `MULTIAGENT` & `Sequential Agents` (`buildChatflow.ts` -> `buildAgentGraph.ts`)
`buildAgentGraph.ts` inspects `endingNodes` and branches on whether `seqAgentNodes` (`category === 'Sequential Agents'`) are present:

1. **`MULTIAGENT` (`compileMultiAgentsGraph`)**:
   - **Flowise Semantics**: LangGraph `StateGraph<ITeamState>` with `Supervisor` and `Worker` nodes (`packages/components/nodes/multiagents/`). The `Supervisor` routes `next` among `team_members` until `FINISH`.
   - **ADK Mapping**: A coordinator `LlmAgent` (the `Supervisor`) with `sub_agents=[worker_1, worker_2, ...]` (for LLM-driven `transfer_to_agent`) or `tools=[AgentTool(worker_1), ...]` (when the supervisor must synthesize worker outputs before replying). Nested supervisors map to hierarchical `sub_agents`.

2. **`Sequential Agents` (`compileSeqAgentsGraph`)**:
   - **Flowise Semantics**: LangGraph `StateGraph<ISeqAgentsState>` built from `packages/components/nodes/sequentialagents/` (`Start`, `Agent`, `LLMNode`, `Condition`, `ConditionAgent`, `CustomFunction`, `ExecuteFlow`, `Loop`, `State`, `ToolNode`, `End`).
   - **ADK Mapping**:
     - `Start` / `State` -> Session state initialization & schema
     - `Agent` / `LLMNode` -> `LlmAgent` with `output_key`
     - `ToolNode` -> `FunctionTool` / `LlmAgent` tool-execution step
     - `Condition` / `ConditionAgent` -> Custom `BaseAgent` router or `LlmAgent` with `transfer_to_agent`
     - `Loop` -> `LoopAgent(max_iterations=...)`
     - `ExecuteFlow` -> `AgentTool` or `RemoteA2aAgent` (over A2A)
     - `CustomFunction` -> Deterministic `BaseAgent`
     - `End` -> Terminal `Event` emission

### 4.3 `AGENTFLOW` (Agentflow v2: `executeAgentFlow()` in `packages/server/src/utils/buildAgentflow.ts`)
- **Flowise Semantics**: Queue-based graph execution (`nodeExecutionQueue`, `waitingNodes` fan-in join barrier, `loopCounts` bounded loop counter, `IAgentFlowRuntime { state, chatHistory, form, webhook }`, `Execution` persistence, and `humanInputAgentflow` pause/resume). Filters out `stickyNoteAgentflow`.
- **ADK Mapping**: Compiles into an ADK workflow tree rooted at a `SequentialAgent` or custom `BaseAgent` graph orchestrator that preserves exact Flowise Agentflow v2 semantics:
  - **Linear chains** -> `SequentialAgent`
  - **Fan-out / Fan-in (`waitingNodes`)** -> `ParallelAgent` followed by join step
  - **Conditional branching (`conditionAgentflow`, `conditionAgentAgentflow`)** -> Custom `BaseAgent` branch selector or `LlmAgent` router
  - **Bounded loops (`loopAgentflow`) & sub-flows (`iterationAgentflow` via `parentNode`)** -> `LoopAgent` (with `escalate=True` on exit)
  - **Human-in-the-loop (`humanInputAgentflow`)** -> ADK `ToolConfirmation` / long-running tool / session-paused `BaseAgent` persisted in `VertexAiSessionService` until resumed.

All **15 `agentflow` v2 node types** (`packages/components/nodes/agentflow/`) map as follows:

| # | Flowise Agentflow v2 Node (`data.name`) | ADK Target Construct |
|---|---|---|
| 1 | `startAgentflow` | Entry `BaseAgent` / `Runner` input adapter (`chatInput`, `formInput`, `webhookTrigger`, `scheduleInput`) + initial `state_delta` |
| 2 | `agentAgentflow` | `LlmAgent` with `tools`, `instruction`, `output_key`, optional `output_schema` |
| 3 | `llmAgentflow` | `LlmAgent` (no tools, structured/text generation, `output_key`) |
| 4 | `conditionAgentflow` | Deterministic `BaseAgent` evaluating `ICondition` rules against `ctx.session.state` and routing to target branch |
| 5 | `conditionAgentAgentflow` | `LlmAgent` classifier with `output_schema` / `sub_agents` routing to matched branch |
| 6 | `customFunctionAgentflow` | Deterministic `BaseAgent` (or `FunctionTool`) executing sandboxed Python logic and writing `state_delta` |
| 7 | `directReplyAgentflow` | Terminal `BaseAgent` yielding final `Event` with resolved template text from `ctx.session.state` |
| 8 | `executeFlowAgentflow` | `AgentTool` / sub-`Runner` invocation (local) or `RemoteA2aAgent` (distributed A2A) |
| 9 | `httpAgentflow` | `BaseAgent` / `FunctionTool` using `httpx.AsyncClient` and storing response in `state_delta` |
| 10 | `humanInputAgentflow` | Pause/resume `BaseAgent` or ADK long-running `FunctionTool` checkpointed in `SessionService` |
| 11 | `iterationAgentflow` | `LoopAgent` iterating over array in `ctx.session.state`, executing `parentNode`-scoped `sub_agents` |
| 12 | `loopAgentflow` | `LoopAgent(max_iterations=...)` jumping back to target node until condition or max loop count |
| 13 | `retrieverAgentflow` | `BaseAgent` / `FunctionTool` querying `VertexAiRagMemoryService` or vector store |
| 14 | `toolAgentflow` | Deterministic `BaseAgent` invoking a registered `FunctionTool` or `MCPToolset` tool directly |
| 15 | `stickyNoteAgentflow` | Ignored during parsing/compilation (UI-only annotation) |

### 4.4 `ASSISTANT` (`packages/server/src/services/assistants/index.ts`)
- **Flowise Semantics**: Manages OpenAI/Azure/Custom Assistants (`AssistantType = 'CUSTOM' | 'OPENAI' | 'AZURE'`) with `instructions`, `model`, `tools` (`file_search`, `code_interpreter`, `function`), and `tool_resources` (vector stores).
- **ADK Mapping**: Compiles directly to an `LlmAgent` configured with `instruction`, Gemini model, `VertexAiRagMemoryService` (for `file_search`), `BuiltInCodeExecutor` / Vertex AI Code Execution (for `code_interpreter`), and `FunctionTool`s.

---

## 5. Complete Coverage of All 25 Node Directories & 26 Categories

`packages/components/nodes/` contains **25 directories** and **26 distinct `this.category` values** (notably, `packages/components/nodes/tools/` houses both `Tools` and `Tools (MCP)`).

| # | Directory (`nodes/...`) | `this.category` | Representative Nodes | ADK / Google-Centric Mapping |
|---|---|---|---|---|
| 1 | `agentflow` | `Agent Flows` | 15 v2 nodes (`startAgentflow`..`stickyNoteAgentflow`) | ADK workflow tree (`SequentialAgent`, `ParallelAgent`, `LoopAgent`, `LlmAgent`, `BaseAgent`) |
| 2 | `agents` | `Agents` | `ToolAgent`, `ReActAgentChat`, `ConversationalRetrievalToolAgent`, `OpenAIAssistant` | `LlmAgent` with `tools`, `Planner`, `AgentTool` |
| 3 | `analytic` | `Analytic` | `Arize`, `LangFuse`, `LangSmith`, `LangWatch`, `Lunary`, `Opik`, `Phoenix` | ADK OpenTelemetry (`CloudTraceSpanExporter`) + `before_*/after_*` observability plugins |
| 4 | `cache` | `Cache` | `InMemoryCache`, `RedisCache`, `UpstashRedisCache`, `MomentoCache` | Vertex AI Context Caching + `before_model_callback` / Cloud Memorystore (Redis) |
| 5 | `chains` | `Chains` | `LLMChain`, `ConversationChain`, `RetrievalQAChain`, `MultiPromptChain`, `SqlDatabaseChain` | `LlmAgent`, `SequentialAgent`, `VertexAiRagMemoryService` |
| 6 | `chatmodels` | `Chat Models` | `ChatGoogleGenerativeAI`, `ChatGoogleVertexAI`, `ChatAnthropic`, `AzureChatOpenAI`, `ChatLitellm` | `google.adk.models.Gemini` (Vertex AI / AI Studio) or `LiteLlm` wrapper |
| 7 | `documentloaders` | `Document Loaders` | `File`, `Pdf`, `Csv`, `Docx`, `Cheerio`, `Confluence`, `DocumentStore` | Offline/Cloud Run ingestion jobs -> GCS + Vertex AI RAG Engine / Document AI |
| 8 | `embeddings` | `Embeddings` | `GoogleGenerativeAIEmbedding`, `GoogleVertexAIEmbedding`, `OpenAIEmbedding` | Vertex AI `text-embedding-004` / `gemini-embedding-001` |
| 9 | `engine` | `Engine` | `ChatEngine`, `QueryEngine`, `SubQuestionQueryEngine` | `LlmAgent` + `ParallelAgent` sub-question decomposition + `VertexAiRagMemoryService` |
| 10 | `graphs` | `Graph` | `Neo4j` | `FunctionTool` / `MCPToolset` querying Neo4j or Spanner Graph |
| 11 | `llms` | `LLMs` | `GoogleVertexAI`, `OpenAI`, `Ollama`, `AWSBedrock` | `Gemini` (Vertex AI) / `LiteLlm` / custom `BaseLlm` |
| 12 | `memory` | `Memory` | `BufferMemory`, `BufferWindowMemory`, `ConversationSummaryMemory`, `RedisBackedChatMemory`, `Mem0`, `ZepMemory` | `InMemorySessionService` / `VertexAiSessionService` + `VertexAiMemoryBankService` |
| 13 | `moderation` | `Moderation` | `OpenAIModeration`, `SimplePromptModeration` | `before_model_callback` / `after_model_callback` + Google Cloud **Model Armor** |
| 14 | `multiagents` | `Multi Agents` | `Supervisor`, `Worker` | Coordinator `LlmAgent` + `sub_agents` / `AgentTool` (or `RemoteA2aAgent`) |
| 15 | `outputparsers` | `Output Parsers` | `StructuredOutputParser`, `StructuredOutputParserAdvanced`, `CSVListOutputParser`, `CustomListOutputParser` | `LlmAgent(output_schema=PydanticModel)` |
| 16 | `prompts` | `Prompts` | `PromptTemplate`, `ChatPromptTemplate`, `FewShotPromptTemplate`, `PromptLangfuse` | `LlmAgent.instruction` with `{state_var}` templating |
| 17 | `recordmanager` | `Record Manager` | `PostgresRecordManager`, `MySQLRecordManager`, `SQLiteRecordManager` | Cloud SQL / Vertex AI RAG Engine incremental sync metadata |
| 18 | `responsesynthesizer` | `Response Synthesizer` | `CompactRefine`, `Refine`, `SimpleResponseBuilder`, `TreeSummarize` | `LlmAgent` synthesis step / `ParallelAgent` + reducer `LlmAgent` |
| 19 | `retrievers` | `Retrievers` | `VectorStoreRetriever`, `MultiQueryRetriever`, `HydeRetriever`, `CohereRerankRetriever` | `VertexAiRagMemoryService` / `FunctionTool` + Vertex AI Ranking API |
| 20 | `sequentialagents` | `Sequential Agents` | `Start`, `Agent`, `LLMNode`, `Condition`, `ConditionAgent`, `CustomFunction`, `ExecuteFlow`, `Loop`, `State`, `ToolNode`, `End` | `SequentialAgent`, `LoopAgent`, `LlmAgent`, `BaseAgent` router, `FunctionTool` |
| 21 | `speechtotext` | `SpeechToText` | `assemblyai` | Google Cloud Speech-to-Text / Gemini Multimodal Audio (ADK Bidi-streaming) |
| 22 | `textsplitters` | `Text Splitters` | `RecursiveCharacterTextSplitter`, `CharacterTextSplitter`, `CodeTextSplitter`, `MarkdownTextSplitter`, `TokenTextSplitter` | Ingestion chunker (or Vertex AI RAG Engine managed chunking) |
| 23a | `tools` | `Tools` | `CustomTool`, `ChatflowTool`, `AgentAsTool`, `Calculator`, `BraveSearchAPI`, `Gmail`, `GoogleCalendar` | `FunctionTool`, `AgentTool`, `RemoteA2aAgent`, Google Workspace APIs |
| 23b | `tools` | `Tools (MCP)` | `MCPToolkit`, `MCPTool`, `CustomMCP`, `BraveSearchMCP`, `FilesystemMCP` | ADK `MCPToolset` (`StdioConnectionParams`, `SseConnectionParams`, `StreamableHTTPConnectionParams`) |
| 24 | `utilities` | `Utilities` | `CustomFunction`, `GetVariable`, `SetVariable`, `IfElseFunction`, `StickyNote` | `BaseAgent` reading/writing `ctx.session.state`; `StickyNote` stripped |
| 25 | `vectorstores` | `Vector Stores` | `InMemory`, `Postgres`, `Pinecone`, `Qdrant`, `Chroma`, `Milvus`, `Faiss` | Vertex AI Vector Search / Vertex AI RAG Engine / Cloud SQL `pgvector` |

---

## 6. A2A (Agent-to-Agent) Protocol Integration

The **Agent-to-Agent (A2A)** protocol enables opaque, cross-framework agent interoperability over HTTP/JSON-RPC and SSE. In a Flowise-to-ADK migration, A2A solves three architectural problems:

1. **Exposing Compiled Flowise Workflows as A2A Servers (`to_a2a()`)**:
   Any compiled ADK `root_agent` can be exposed as a standard A2A service using `google.adk.a2a.utils.agent_to_a2a.to_a2a(root_agent, host=..., port=...)`. ADK automatically generates an **`AgentCard`** (`/.well-known/agent-card.json`) describing skills, capabilities, and input/output modes, and maps A2A `Task` / `Message` / `Artifact` lifecycle events to `Runner.run_async()`.
2. **Distributed Cross-Flow & Multi-Agent Calls (`RemoteA2aAgent`)**:
   - **`executeFlowAgentflow` / `ExecuteFlow` / `ChatflowTool` / `AgentAsTool`**: Instead of in-process recursive `executeFlow()` calls, sub-flows deployed as separate services are bound via `RemoteA2aAgent(name=..., agent_card="https://.../agent-card.json")` and attached as `sub_agents` or wrapped in `AgentTool`.
   - **`Supervisor` / `Worker`**: A `Supervisor` `LlmAgent` can orchestrate remote `Worker` agents running in independent Cloud Run services or Vertex AI Agent Engine instances via `RemoteA2aAgent`, preserving isolation and independent scaling.
3. **Hybrid Flowise ↔ ADK Incremental Migration**:
   During phased migration, a legacy Flowise Node.js instance can invoke newly ported Python ADK workflows over A2A (via `httpAgentflow` or a custom A2A tool), while a Python ADK `Runner` can call unmigrated Flowise workflows wrapped behind an A2A adapter.

---

## 7. Google-Centric Constructs & Production Deployment

Porting to Python ADK unlocks first-class integration with Google Cloud's managed agent infrastructure:

| Concern | Flowise (Node.js) | Python ADK + Google Cloud Construct |
|---|---|---|
| **Foundation Models** | LangChain `ChatGoogleGenerativeAI` / `ChatGoogleVertexAI` | `google.adk.models.Gemini` (e.g., `gemini-2.5-flash`, `gemini-2.5-pro`) via Vertex AI (`GOOGLE_GENAI_USE_VERTEXAI=TRUE`) |
| **Session Persistence** | TypeORM `ChatMessage` & `Execution` tables | `VertexAiSessionService` (managed durable `Session` & `State` for Agent Engine) or Cloud SQL `DatabaseSessionService` |
| **Long-Term Memory** | `AgentMemory`, `Mem0`, `ZepMemory` | `VertexAiMemoryBankService` (automated fact extraction & cross-session recall) |
| **RAG / Knowledge Base** | `DocumentLoaders` + `TextSplitters` + `VectorStores` + `Retrievers` | `VertexAiRagMemoryService` backed by Vertex AI RAG Engine & Vertex AI Vector Search |
| **Artifacts & Files** | Local disk / S3 / GCS (`addSingleFileToStorage`) | `GcsArtifactService` (versioned binary/image/document artifacts in Google Cloud Storage) |
| **MCP Tooling** | `Tools (MCP)` (`MCPToolkit`, `CustomMCP`) | `google.adk.tools.mcp_tool.MCPToolset` connecting to local stdio or remote Cloud Run MCP servers |
| **Safety & Guardrails** | `Moderation` nodes (`SimplePromptModeration`, `OpenAIModeration`) | `before_model_callback` / `after_model_callback` calling **Google Cloud Model Armor** (`sanitize_user_prompt`, `sanitize_model_response`) |
| **Observability** | `Analytic` nodes (`LangFuse`, `LangSmith`, `Arize`) | ADK built-in **OpenTelemetry** instrumentation exporting spans to **Google Cloud Trace** & Cloud Logging |
| **Hosting & Scaling** | Express server / BullMQ worker containers | **Vertex AI Agent Engine** (managed ADK runtime) or **Cloud Run** (containerized FastAPI + `to_a2a()` / `adk api_server`) |

---

## 8. Runnable Proof-of-Concept (`poc/flowise_adk_poc/`)

A minimal, runnable Python ADK Proof-of-Concept in `poc/flowise_adk_poc/` validates this architecture end-to-end without requiring external API keys:

- `poc/flowise_adk_poc/src/flowise_adk_poc/parser.py`: Parses Flowise `IReactFlowObject` JSON (`nodes`, `edges`), strips `stickyNoteAgentflow`, validates `startAgentflow`, and builds a `FlowGraph` IR.
- `poc/flowise_adk_poc/src/flowise_adk_poc/compiler.py`: Compiles the `FlowGraph` into real `google-adk` agents (`LlmAgent`, `SequentialAgent`, `LoopAgent`, `BaseAgent`, `FunctionTool`) using a deterministic offline `BaseLlm` when no external model key is configured.
- `poc/flowise_adk_poc/src/flowise_adk_poc/runtime.py` & `cli.py`: Executes the compiled agent tree on `google.adk.runners.Runner` + `InMemorySessionService`, returning the final response, `Session.state`, and visited agent events.
- `poc/flowise_adk_poc/examples/sample_agentflow.json`: A realistic Flowise Agentflow v2 workflow (`startAgentflow` -> `customFunctionAgentflow` -> `conditionAgentflow` -> `llmAgentflow` -> `directReplyAgentflow`) demonstrating state propagation, conditional branching, LLM synthesis, and direct reply.
