# AI Code Tool - Alternative to MCP

## Architecture

```
ai-code-tool/
├── packages/
│   ├── runtime/              # Core package with sandbox & tools
│   ├── mcp-server/           # MCP server for Cursor/Claude integration
│   └── services/
│       ├── echo/             # Minimal test service
│       └── filesystem/       # File system service
├── example/                  # Example integration
└── docs/
    └── spec.md               # Standard specification
```

## 1. Specification (docs/spec.md)

Defines:

- Service package structure (package.json with `aiCodeTool` field)
- TypeScript definition format (.d.ts with JSDoc)
- Keywords system for service discovery
- Tool definitions (`find_service`, `exec`)

## 2. Runtime Package (packages/runtime)

**Sandbox** (`src/sandbox.ts`):

- Uses Node.js `vm` module for code execution
- Top-level await support
- Timeout protection
- console.log capturing

**Service Loader** (`src/service-loader.ts`):

- Loads services from node_modules
- Parses package.json for keywords and type paths
- Builds keyword index for find_service

**Tools** (`src/tools/`):

- `find_service.ts`: Searches services by keywords, returns .d.ts content
- `exec.ts`: Executes code in sandbox, injects requested services

## 3. Example Services

**Echo Service** (`packages/services/echo`):

- Minimal service for testing
- Keywords: `["echo", "test", "debug"]`
- Methods: `echo(msg)`, `reverse(msg)`, `repeat(msg, times)`

**Filesystem Service** (`packages/services/filesystem`):

- Practical file system service
- Keywords: `["filesystem", "files", "fs", "read", "write"]`
- Methods: `readFile(path)`, `writeFile(path, content)`, `listDir(path)`

## 4. MCP Server (packages/mcp-server)

Provides MCP-compatible interface for:

- Cursor IDE
- Claude Desktop
- Other MCP clients

## 5. Example Integration (example/)

Shows how to build a custom service stack:

- `package.json` with workspace dependencies
- Test script demonstrating all features

## Technical Details

- **Sandbox**: Node.js `vm` module (see sandbox-research.md)
- **Async**: Top-level await via async wrapper
- **Auth**: Environment variables, services read these themselves
- **Output**: console.log is captured and returned
