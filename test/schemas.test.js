import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "fs";
import { fileURLToPath } from "url";
import { join, dirname } from "path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const root = join(__dirname, "..");

const JSON_SCHEMA_FILES = [
    "versions/v1/rpc/rpc.json",
    "versions/v1/errors/errors.json",
    "versions/v1/tools/core.json",
    "versions/v1/tools/input/index.json",
    "versions/v1/tools/output/index.json",
    "versions/v1/context/memory.json",
    "versions/v1/context/snapshot.json",
    "versions/v1/context/workspace.json",
    "versions/v1/recipes/pipeline.json",
    "versions/v1/recipes/step.json",
    "versions/v1/capabilities/capabilities.json",
    "versions/v1/negotiation/negotiation.json",
    "governance/rules.json",
    "governance/compatibility.json",
];

describe("JSON schema files parse as valid JSON", () => {
    for (const file of JSON_SCHEMA_FILES) {
        test(file, () => {
            const raw = readFileSync(join(root, file), "utf8");
            const parsed = JSON.parse(raw);
            assert.ok(parsed !== null && typeof parsed === "object", `${file} should be a JSON object`);
        });
    }
});

describe("recipe schema files are non-empty and structurally correct", () => {
    test("pipeline.json has type:object and requires steps", () => {
        const raw = readFileSync(join(root, "versions/v1/recipes/pipeline.json"), "utf8");
        assert.ok(raw.trim().length > 0, "pipeline.json must not be empty");
        const schema = JSON.parse(raw);
        assert.equal(schema.type, "object");
        assert.ok(Array.isArray(schema.required), "pipeline.json must have 'required' array");
        assert.ok(schema.required.includes("steps"), "pipeline.json must require 'steps'");
    });

    test("step.json has type:object and requires type field", () => {
        const raw = readFileSync(join(root, "versions/v1/recipes/step.json"), "utf8");
        assert.ok(raw.trim().length > 0, "step.json must not be empty");
        const schema = JSON.parse(raw);
        assert.equal(schema.type, "object");
        assert.ok(Array.isArray(schema.required), "step.json must have 'required' array");
        assert.ok(schema.required.includes("type"), "step.json must require 'type'");
    });
});

describe("error schema uses string error codes", () => {
    test("errors.json $defs.error.properties.code is type string", () => {
        const schema = JSON.parse(readFileSync(join(root, "versions/v1/errors/errors.json"), "utf8"));
        const codeProp = schema.$defs?.error?.properties?.code;
        assert.ok(codeProp, "errors.json must have $defs.error.properties.code");
        assert.equal(codeProp.type, "string", "error.code must be type string, not integer");
    });

    test("errors.json registry contains all required codes", () => {
        const schema = JSON.parse(readFileSync(join(root, "versions/v1/errors/errors.json"), "utf8"));
        const codes = schema.registry.map(e => e.code);
        const required = [
            "UNAUTHORIZED", "UNKNOWN_METHOD", "INTERNAL_ERROR", "TIMEOUT",
            "INVALID_RPC", "INVALID_PARAMS", "VALIDATION_ERROR",
            "TRANSPORT_ERROR", "TRANSPORT_CLOSED", "KERNEL_ERROR", "TOOL_ERROR", "MEMORY_ERROR"
        ];
        for (const code of required) {
            assert.ok(codes.includes(code), `registry must include error code: ${code}`);
        }
    });
});

describe("tool schemas use dot-notation names", () => {
    test("all tool names in input/index.json use dot notation", () => {
        const schema = JSON.parse(readFileSync(join(root, "versions/v1/tools/input/index.json"), "utf8"));
        for (const name of Object.keys(schema.properties)) {
            assert.ok(name.includes("."), `tool name '${name}' must use dot notation (e.g. core.readFile)`);
            assert.ok(!name.includes("_"), `tool name '${name}' must not use underscore`);
        }
    });
});
