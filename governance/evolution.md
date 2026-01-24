# MCP-Protocol Evolution

## Purpose

This document defines how MCP-Protocol evolves without destabilizing running systems.

Protocol is constitutional law. Contracts are versioned and immutable once published.

## Change Types

### Breaking (Major)
- Removes or renames a published tool
- Changes tool params/result schema incompatibly
- Changes context schemas incompatibly
- Changes the meaning of error codes/names
- Changes negotiation rules such that previously valid sessions become invalid

### Additive (Minor)
- Adds new tools
- Adds optional schema fields
- Adds new context types
- Adds new error codes
- Adds new capability flags

### Patch
- Documentation fixes and clarifications
- Schema tightening that does not invalidate previously valid payloads

## Release Process

1. Propose changes in a branch.
2. Update or add schema files under a new protocol version if required.
3. Ensure previous versions remain unchanged.
4. Provide a changelog entry.
5. Validate contracts against existing components before wiring enforcement.

## Enforcement Stages

### Phase A — Mirror
Protocol exists as a specification repository.
No component is required to import or enforce it at runtime.

### Phase B — Authority
mcp-server and mcp-bridge validate tool calls, recipes, and context blocks against protocol schemas.

### Phase C — Service
mcp-protocol becomes a running service providing:
- schema registry
- validation API
- capability negotiation
- compatibility resolution
- admission control

## Non-Negotiables

- Published versions are immutable.
- Silent breaking changes are forbidden.
- Compatibility rules must be machine-checkable over time.
