export const PROTOCOL_VERSION = "v1";

export const paths = {
    root: new URL(".", import.meta.url).pathname,
    v1: {
        rpc:          new URL("./versions/v1/rpc/rpc.json", import.meta.url).pathname,
        tools:        new URL("./versions/v1/tools/core.json", import.meta.url).pathname,
        toolInput:    new URL("./versions/v1/tools/input/index.json", import.meta.url).pathname,
        toolOutput:   new URL("./versions/v1/tools/output/index.json", import.meta.url).pathname,
        context:      new URL("./versions/v1/context", import.meta.url).pathname,
        errors:       new URL("./versions/v1/errors/errors.json", import.meta.url).pathname,
        capabilities: new URL("./versions/v1/capabilities/capabilities.json", import.meta.url).pathname,
        negotiation:  new URL("./versions/v1/negotiation/negotiation.json", import.meta.url).pathname,
        recipes:      new URL("./versions/v1/recipes", import.meta.url).pathname,
        governance:   new URL("./governance", import.meta.url).pathname,
    }
};

export {
    validateToolInput,
    validateToolOutput,
    validateJsonRpcMessage,
    validateContextBlock,
    validateRecipe,
    validateWithSchema,
    getToolInputSchema,
    getToolOutputSchema,
    loadSchema,
} from "./src/validator.js";

export default {
    PROTOCOL_VERSION,
    paths,
};
