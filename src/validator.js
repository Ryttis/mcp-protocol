import Ajv from "ajv";
import addFormats from "ajv-formats";
import { readFileSync } from "fs";
import { fileURLToPath } from "url";
import { join, dirname } from "path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const rootDir = join(__dirname, "..");

function loadJson(rel) {
    return JSON.parse(readFileSync(join(rootDir, rel), "utf8"));
}

const ajv = new Ajv({ strict: false, allErrors: true });
addFormats(ajv);

// Load all schemas
const schemas = {
    rpc:             loadJson("versions/v1/rpc/rpc.json"),
    errors:          loadJson("versions/v1/errors/errors.json"),
    toolsCore:       loadJson("versions/v1/tools/core.json"),
    toolInput:       loadJson("versions/v1/tools/input/index.json"),
    toolOutput:      loadJson("versions/v1/tools/output/index.json"),
    contextMemory:   loadJson("versions/v1/context/memory.json"),
    contextSnapshot: loadJson("versions/v1/context/snapshot.json"),
    contextWorkspace:loadJson("versions/v1/context/workspace.json"),
    pipeline:        loadJson("versions/v1/recipes/pipeline.json"),
    step:            loadJson("versions/v1/recipes/step.json"),
    capabilities:    loadJson("versions/v1/capabilities/capabilities.json"),
    negotiation:     loadJson("versions/v1/negotiation/negotiation.json"),
};

// Register all schemas so cross-$id references resolve
for (const schema of Object.values(schemas)) {
    if (schema && schema.$id) {
        try { ajv.addSchema(schema); } catch (_) { /* already added */ }
    }
}

// Compile top-level validators (lazy)
let _validateRpc = null;
let _validatePipeline = null;
let _validateMemory = null;
let _validateSnapshot = null;
let _validateWorkspace = null;

function getRpcValidator() {
    if (!_validateRpc) _validateRpc = ajv.compile(schemas.rpc);
    return _validateRpc;
}

function getPipelineValidator() {
    if (!_validatePipeline) _validatePipeline = ajv.compile(schemas.pipeline);
    return _validatePipeline;
}

function getMemoryValidator() {
    if (!_validateMemory) _validateMemory = ajv.compile(schemas.contextMemory);
    return _validateMemory;
}

function getSnapshotValidator() {
    if (!_validateSnapshot) _validateSnapshot = ajv.compile(schemas.contextSnapshot);
    return _validateSnapshot;
}

function getWorkspaceValidator() {
    if (!_validateWorkspace) _validateWorkspace = ajv.compile(schemas.contextWorkspace);
    return _validateWorkspace;
}

// Cache compiled per-tool validators
const inputValidatorCache = {};
const outputValidatorCache = {};

function getToolInputValidator(toolName) {
    if (!inputValidatorCache[toolName]) {
        const schema = schemas.toolInput.properties?.[toolName];
        if (!schema) return null;
        inputValidatorCache[toolName] = ajv.compile(schema);
    }
    return inputValidatorCache[toolName];
}

function getToolOutputValidator(toolName) {
    if (!outputValidatorCache[toolName]) {
        const schema = schemas.toolOutput.properties?.[toolName];
        if (!schema) return null;
        outputValidatorCache[toolName] = ajv.compile(schema);
    }
    return outputValidatorCache[toolName];
}

function makeResult(valid, ajvErrors) {
    if (valid) return { ok: true, errors: [] };
    const errors = (ajvErrors || []).map(e => ({
        path: e.instancePath || "",
        message: e.message || "validation failed",
        params: e.params || {}
    }));
    return { ok: false, errors };
}

// ─── Public API ───────────────────────────────────────────────────────────────

export function validateToolInput(toolName, payload) {
    const validate = getToolInputValidator(toolName);
    if (!validate) {
        return { ok: false, errors: [{ path: "", message: `Unknown tool: ${toolName}`, params: {} }] };
    }
    return makeResult(validate(payload), validate.errors);
}

export function validateToolOutput(toolName, payload) {
    const validate = getToolOutputValidator(toolName);
    if (!validate) {
        return { ok: false, errors: [{ path: "", message: `Unknown tool: ${toolName}`, params: {} }] };
    }
    return makeResult(validate(payload), validate.errors);
}

export function validateJsonRpcMessage(payload) {
    const validate = getRpcValidator();
    return makeResult(validate(payload), validate.errors);
}

export function validateContextBlock(payload) {
    if (!payload || typeof payload !== "object" || !payload.type) {
        return { ok: false, errors: [{ path: "", message: "Context block missing 'type' field", params: {} }] };
    }
    let validate;
    switch (payload.type) {
        case "mcp.context.memory":   validate = getMemoryValidator();   break;
        case "mcp.context.snapshot": validate = getSnapshotValidator(); break;
        case "mcp.context.workspace":validate = getWorkspaceValidator();break;
        default:
            return { ok: false, errors: [{ path: "/type", message: `Unknown context type: ${payload.type}`, params: {} }] };
    }
    return makeResult(validate(payload), validate.errors);
}

export function validateRecipe(payload) {
    const validate = getPipelineValidator();
    return makeResult(validate(payload), validate.errors);
}

export function validateWithSchema(schema, payload) {
    try {
        const validate = ajv.compile(schema);
        return makeResult(validate(payload), validate.errors);
    } catch (err) {
        return { ok: false, errors: [{ path: "", message: `Schema compilation error: ${err.message}`, params: {} }] };
    }
}

export function getToolInputSchema(toolName) {
    return schemas.toolInput.properties?.[toolName] ?? null;
}

export function getToolOutputSchema(toolName) {
    return schemas.toolOutput.properties?.[toolName] ?? null;
}

export async function loadSchema(key) {
    const byKey = {
        rpc:             schemas.rpc,
        errors:          schemas.errors,
        tools:           schemas.toolsCore,
        "tools/input":   schemas.toolInput,
        "tools/output":  schemas.toolOutput,
        "context/memory":   schemas.contextMemory,
        "context/snapshot": schemas.contextSnapshot,
        "context/workspace":schemas.contextWorkspace,
        "recipes/pipeline": schemas.pipeline,
        "recipes/step":     schemas.step,
        capabilities:    schemas.capabilities,
        negotiation:     schemas.negotiation,
    };
    if (byKey[key]) return byKey[key];
    try {
        return JSON.parse(readFileSync(key, "utf8"));
    } catch {
        return null;
    }
}
