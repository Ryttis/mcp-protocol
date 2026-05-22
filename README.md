# MCP-Protocol

## Constitutional Contract Layer — Phase B-lite

`mcp-protocol` is the shared schema and validation package for the local MCP ecosystem.
It is the single source of truth for:

- JSON-RPC 2.0 message shapes
- Tool input and output schemas (`core.readFile`, `core.memoryQuery`, etc.)
- Context block schemas (`mcp.context.memory`, `mcp.context.snapshot`, `mcp.context.workspace`)
- Error codes and error taxonomy
- Capability negotiation contracts
- Recipe pipeline and step schemas
- Governance and compatibility rules

All components — `mcp-server`, `mcp-bridge`, `mcp-memory` — should import from this package
rather than maintaining their own copies of these contracts.

---

## Installation (sibling repos)

Add as a local file dependency:

```json
"mcp-protocol": "file:../mcp-protocol"
```

Then run `npm install`.

---

## Usage

```js
import {
    validateToolInput,
    validateToolOutput,
    validateJsonRpcMessage,
    validateContextBlock,
    validateRecipe,
    validateWithSchema,
    getToolInputSchema,
    getToolOutputSchema,
    loadSchema,
    PROTOCOL_VERSION,
    paths,
} from "mcp-protocol";

// Validate a tool call before dispatching
const { ok, errors } = validateToolInput("core.memoryQuery", { query: "recent changes" });
if (!ok) console.error(errors);

// Validate a JSON-RPC message at the transport boundary
const msg = { jsonrpc: "2.0", method: "core.ping", id: 1, params: {} };
const result = validateJsonRpcMessage(msg);

// Validate a context block received from mcp-memory
const block = { type: "mcp.context.memory", version: "v1", content: "..." };
const { ok: blockOk } = validateContextBlock(block);

// Validate an agent recipe before execution
const recipe = { name: "scan", steps: [{ type: "scan-project" }] };
const { ok: recipeOk } = validateRecipe(recipe);
```

All validators return:
```js
{ ok: true,  errors: [] }
{ ok: false, errors: [{ path, message, params }] }
```

---

## Covered Tool Contracts

| Tool | Input | Output |
|------|-------|--------|
| core.memoryQuery | query, topK? | { results: array } |
| core.memoryIngest | text, id?, metadata? | { ok, id? } |
| core.readFile | path | { content } |
| core.writeFile | path, content | { ok } |
| core.listDir | path | { entries } |
| core.analyzeFile | path, task?, prompt? | { text?, analysis?, result? } |
| core.llmComplete | prompt, systemPrompt?, model? | { text } |
| core.ping | — | { ok?, pong?, message? } |
| core.getTime | — | { now?, timestamp?, time? } |
| core.runCommand | command, args?, cwd? | { stdout?, stderr?, code?, ok? } |

---

## Validator API

| Function | Description |
|----------|-------------|
| `validateToolInput(toolName, payload)` | Validates tool input params against the protocol schema |
| `validateToolOutput(toolName, payload)` | Validates tool output against the protocol schema |
| `validateJsonRpcMessage(payload)` | Validates a JSON-RPC 2.0 message (request/response/notification/batch) |
| `validateContextBlock(payload)` | Validates a context block by type (memory/snapshot/workspace) |
| `validateRecipe(payload)` | Validates an agent recipe pipeline |
| `validateWithSchema(schema, payload)` | Validates an arbitrary payload against any JSON Schema object |
| `getToolInputSchema(toolName)` | Returns the raw input JSON Schema for a tool |
| `getToolOutputSchema(toolName)` | Returns the raw output JSON Schema for a tool |
| `loadSchema(key)` | Loads a schema by key name or file path |

---

## Repository Layout

```
versions/v1/
  rpc/rpc.json              — JSON-RPC 2.0 message contract
  errors/errors.json        — Error taxonomy + code registry
  tools/core.json           — Tool contract shape definition
  tools/input/index.json    — Tool input schemas
  tools/output/index.json   — Tool output schemas
  context/memory.json       — mcp.context.memory block schema
  context/snapshot.json     — mcp.context.snapshot block schema
  context/workspace.json    — mcp.context.workspace block schema
  capabilities/capabilities.json — Component capability schema
  negotiation/negotiation.json   — Handshake / negotiation schema
  recipes/pipeline.json     — Agent recipe pipeline schema
  recipes/step.json         — Agent recipe step schema
governance/
  rules.json                — Governance rules
  compatibility.json        — Breaking vs additive change policy
  evolution.md              — Release and enforcement process
src/
  validator.js              — AJV-backed validation helpers
index.js                    — Package entry point
test/
  schemas.test.js           — JSON parse + structure tests
  validator.test.js         — Validator API tests
```

---

## Protocol Version

```js
import { PROTOCOL_VERSION } from "mcp-protocol";
// "v1"
```

---

## Current Phase

**Phase B-lite** — Schemas are complete and valid. AJV-backed validators are ready.
Sibling repos can add this as a local dependency and call validation at tool dispatch and context boundaries.

**Next**: Add protocol schemas for remaining mcp-server tools (etno.*, factura.*, core.snapshotServer, etc.) and wire validation into mcp-server dispatch boundary.

---

## Architecture Position

```
mcp-server   — Tool kernel and RPC runtime       → imports mcp-protocol
mcp-bridge   — Agent execution and orchestration → imports mcp-protocol
mcp-memory   — Semantic vector store             → imports mcp-protocol
mcp-protocol — Schema authority (this package)
```
