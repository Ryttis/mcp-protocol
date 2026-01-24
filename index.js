export const PROTOCOL_VERSION = "v1";

export const paths = {
    root: new URL(".", import.meta.url).pathname,
    v1: {
        rpc: new URL("./versions/v1/rpc/rpc.json", import.meta.url).pathname,
        tools: new URL("./versions/v1/tools/core.json", import.meta.url).pathname,
        context: new URL("./versions/v1/context", import.meta.url).pathname,
        errors: new URL("./versions/v1/errors/errors.json", import.meta.url).pathname,
        capabilities: new URL("./versions/v1/capabilities/capabilities.json", import.meta.url).pathname,
        negotiation: new URL("./versions/v1/negotiation/negotiation.json", import.meta.url).pathname,
        governance: new URL("./governance", import.meta.url).pathname
    }
};

export default {
    PROTOCOL_VERSION,
    paths
};
