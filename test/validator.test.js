import { test, describe } from "node:test";
import assert from "node:assert/strict";
import {
    validateToolInput,
    validateToolOutput,
    validateJsonRpcMessage,
    validateContextBlock,
    validateRecipe,
    validateWithSchema,
    getToolInputSchema,
    getToolOutputSchema,
} from "../index.js";

// ─── validateToolInput ────────────────────────────────────────────────────────

describe("validateToolInput", () => {
    test("passes for valid core.memoryQuery", () => {
        const result = validateToolInput("core.memoryQuery", { query: "recent project changes" });
        assert.equal(result.ok, true, `expected ok:true, got errors: ${JSON.stringify(result.errors)}`);
        assert.deepEqual(result.errors, []);
    });

    test("passes for valid core.memoryQuery with topK", () => {
        const result = validateToolInput("core.memoryQuery", { query: "hello", topK: 3 });
        assert.equal(result.ok, true);
    });

    test("fails for core.memoryQuery missing required 'query'", () => {
        const result = validateToolInput("core.memoryQuery", { topK: 5 });
        assert.equal(result.ok, false);
        assert.ok(result.errors.length > 0);
    });

    test("fails for core.memoryQuery with extra disallowed field", () => {
        const result = validateToolInput("core.memoryQuery", { query: "x", unknown: true });
        assert.equal(result.ok, false);
    });

    test("passes for valid core.memoryIngest", () => {
        const result = validateToolInput("core.memoryIngest", { text: "some content" });
        assert.equal(result.ok, true);
    });

    test("fails for core.memoryIngest missing 'text'", () => {
        const result = validateToolInput("core.memoryIngest", { id: "abc" });
        assert.equal(result.ok, false);
    });

    test("passes for valid core.readFile", () => {
        const result = validateToolInput("core.readFile", { path: "/tmp/file.txt" });
        assert.equal(result.ok, true);
    });

    test("fails for core.readFile missing path", () => {
        const result = validateToolInput("core.readFile", {});
        assert.equal(result.ok, false);
    });

    test("passes for valid core.llmComplete", () => {
        const result = validateToolInput("core.llmComplete", {
            prompt: "Summarize this file.",
            systemPrompt: "You are a helpful assistant."
        });
        assert.equal(result.ok, true);
    });

    test("fails for unknown tool", () => {
        const result = validateToolInput("core.doesNotExist", { anything: true });
        assert.equal(result.ok, false);
        assert.ok(result.errors[0].message.includes("Unknown tool"));
    });
});

// ─── validateToolOutput ───────────────────────────────────────────────────────

describe("validateToolOutput", () => {
    test("passes for valid core.llmComplete output", () => {
        const result = validateToolOutput("core.llmComplete", { text: "The answer is 42." });
        assert.equal(result.ok, true, JSON.stringify(result.errors));
    });

    test("fails for core.llmComplete output missing 'text'", () => {
        const result = validateToolOutput("core.llmComplete", { content: "wrong key" });
        assert.equal(result.ok, false);
    });

    test("passes for valid core.ping output", () => {
        const result = validateToolOutput("core.ping", { ok: true });
        assert.equal(result.ok, true);
    });

    test("passes for core.ping output with pong field", () => {
        const result = validateToolOutput("core.ping", { pong: true, message: "pong" });
        assert.equal(result.ok, true);
    });

    test("passes for valid core.memoryIngest output", () => {
        const result = validateToolOutput("core.memoryIngest", { ok: true, id: "abc-123" });
        assert.equal(result.ok, true);
    });

    test("fails for core.memoryIngest output missing 'ok'", () => {
        const result = validateToolOutput("core.memoryIngest", { id: "abc" });
        assert.equal(result.ok, false);
    });

    test("fails for unknown tool output", () => {
        const result = validateToolOutput("core.ghost", {});
        assert.equal(result.ok, false);
        assert.ok(result.errors[0].message.includes("Unknown tool"));
    });
});

// ─── validateJsonRpcMessage ───────────────────────────────────────────────────

describe("validateJsonRpcMessage", () => {
    test("passes for a valid JSON-RPC request", () => {
        const result = validateJsonRpcMessage({
            jsonrpc: "2.0",
            method: "core.ping",
            id: 1,
            params: {}
        });
        assert.equal(result.ok, true, JSON.stringify(result.errors));
    });

    test("passes for a JSON-RPC request with string id", () => {
        const result = validateJsonRpcMessage({
            jsonrpc: "2.0",
            method: "core.readFile",
            id: "req-001",
            params: { path: "/tmp/x.txt" }
        });
        assert.equal(result.ok, true);
    });

    test("fails for invalid jsonrpc version", () => {
        const result = validateJsonRpcMessage({
            jsonrpc: "1.0",
            method: "core.ping",
            id: 1
        });
        assert.equal(result.ok, false);
        assert.ok(result.errors.length > 0);
    });

    test("fails for missing jsonrpc field", () => {
        const result = validateJsonRpcMessage({
            method: "core.ping",
            id: 1
        });
        assert.equal(result.ok, false);
    });

    test("passes for a valid notification (no id)", () => {
        const result = validateJsonRpcMessage({
            jsonrpc: "2.0",
            method: "core.snapshot"
        });
        assert.equal(result.ok, true);
    });
});

// ─── validateRecipe ───────────────────────────────────────────────────────────

describe("validateRecipe", () => {
    test("passes for a simple recipe with one typed step", () => {
        const result = validateRecipe({
            name: "scan",
            steps: [{ type: "scan-project", id: "s1" }]
        });
        assert.equal(result.ok, true, JSON.stringify(result.errors));
    });

    test("passes for recipe without name (name is optional)", () => {
        const result = validateRecipe({
            steps: [{ type: "analyzeStructure" }]
        });
        assert.equal(result.ok, true);
    });

    test("fails for recipe with empty steps array", () => {
        const result = validateRecipe({ name: "empty", steps: [] });
        assert.equal(result.ok, false);
    });

    test("fails for recipe missing steps entirely", () => {
        const result = validateRecipe({ name: "broken" });
        assert.equal(result.ok, false);
    });

    test("fails for step missing required 'type'", () => {
        const result = validateRecipe({
            steps: [{ id: "no-type-here" }]
        });
        assert.equal(result.ok, false);
    });
});

// ─── validateContextBlock ─────────────────────────────────────────────────────

describe("validateContextBlock", () => {
    test("passes for valid mcp.context.memory block", () => {
        const result = validateContextBlock({
            type: "mcp.context.memory",
            version: "v1",
            content: "Some useful memory content"
        });
        assert.equal(result.ok, true, JSON.stringify(result.errors));
    });

    test("passes for memory block with all optional fields", () => {
        const result = validateContextBlock({
            type: "mcp.context.memory",
            version: "v1",
            id: "mem-001",
            source: "scan-project",
            score: 0.23,
            content: "full content",
            metadata: { project: "mcp-server" }
        });
        assert.equal(result.ok, true);
    });

    test("fails for memory block missing 'content'", () => {
        const result = validateContextBlock({
            type: "mcp.context.memory",
            version: "v1"
        });
        assert.equal(result.ok, false);
    });

    test("fails for unknown context type", () => {
        const result = validateContextBlock({
            type: "mcp.context.unknown",
            version: "v1",
            content: "test"
        });
        assert.equal(result.ok, false);
        assert.ok(result.errors[0].message.includes("Unknown context type"));
    });

    test("fails for context block without type", () => {
        const result = validateContextBlock({ version: "v1", content: "x" });
        assert.equal(result.ok, false);
    });
});

// ─── validateWithSchema ───────────────────────────────────────────────────────

describe("validateWithSchema", () => {
    test("validates a custom schema correctly", () => {
        const schema = {
            type: "object",
            required: ["name"],
            properties: {
                name: { type: "string" }
            }
        };
        assert.equal(validateWithSchema(schema, { name: "Alice" }).ok, true);
        assert.equal(validateWithSchema(schema, { age: 42 }).ok, false);
    });
});

// ─── getToolInputSchema / getToolOutputSchema ─────────────────────────────────

describe("getToolInputSchema / getToolOutputSchema", () => {
    test("returns schema object for known tool", () => {
        const schema = getToolInputSchema("core.memoryQuery");
        assert.ok(schema !== null);
        assert.equal(schema.type, "object");
    });

    test("returns null for unknown tool", () => {
        const schema = getToolInputSchema("core.ghost");
        assert.equal(schema, null);
    });

    test("returns output schema for core.llmComplete", () => {
        const schema = getToolOutputSchema("core.llmComplete");
        assert.ok(schema !== null);
        assert.ok(Array.isArray(schema.required) && schema.required.includes("text"));
    });
});
