# AI Code Tool

An efficient alternative to MCP (Model Context Protocol) for AI-to-service communication.

## Overview

Instead of multiple individual tool calls, AI models write JavaScript code that executes in a secure sandbox with access to registered services. This approach:

- **Saves tokens** by reducing the number of round-trips
- **Enables state** through JavaScript variables within execution
- **Supports logic** via loops, conditions, and transformations
- **Filters output** by only returning `console.log` results

## Quick Start

```bash
# Install all dependencies (uses pnpm workspaces)
pnpm install

# Build all packages
pnpm build

# Run the test example
pnpm test
```

## Usage with Cursor

AI Code Tool includes an MCP server that works with Cursor, Claude Desktop, and other MCP-compatible clients.

### 1. Add to Cursor Settings

Open Cursor Settings → MCP → Add Server, or edit `~/.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "ai-code-tool": {
      "command": "node",
      "args": ["/path/to/ai-code-tool/packages/mcp-server/dist/index.js"],
      "cwd": "/your/working/directory"
    }
  }
}
```

Replace `/path/to/ai-code-tool` with the actual path to this repository.

### 2. Restart Cursor

After adding the configuration, restart Cursor to load the MCP server.

### 3. Use in Chat

Now you can ask Cursor to use the tools:

```
Use find_service to find the echo service, then use exec to reverse the string "Hello World"
```

The AI will:

1. Call `find_service("echo")` to get the TypeScript definitions
2. Call `exec` with code like:
   ```javascript
   const result = echo.reverse("Hello World");
   console.log(result);
   ```
3. Return the output: `dlroW olleH`

## Architecture

```
ai-code-tool/
├── packages/
│   ├── runtime/           # Core runtime with sandbox
│   ├── mcp-server/        # MCP server for Cursor/Claude
│   └── services/
│       ├── echo/          # Example: Echo service
│       └── filesystem/    # Example: Filesystem service
├── example/               # Example integration
└── docs/
    ├── concept.md         # Concept documentation
    └── spec.md            # Technical specification
```

## Tools

The runtime provides two tools for AI models:

### `find_service`

Searches for services by keyword and returns TypeScript definitions.

```javascript
find_service({ keyword: "echo" });
// Returns TypeScript definitions with JSDoc documentation
```

### `exec`

Executes JavaScript code with access to specified services.

```javascript
exec({
  code: `
    const files = await filesystem.listDir(".");
    for (const file of files) {
      console.log(file.name);
    }
  `,
  services: ["filesystem"],
});
// Returns: { output: "file1.txt\nfile2.txt\n...", error?: string }
```

## Creating a Service

1. Create a new package in `packages/services/`:

```json
{
  "name": "@ai-code-tool/my-service",
  "type": "module",
  "aiCodeTool": {
    "keywords": ["myservice", "api"],
    "types": "./types/index.d.ts",
    "main": "./dist/index.js"
  }
}
```

2. Create TypeScript definitions with JSDoc:

```typescript
// types/index.d.ts
/**
 * My Service description.
 * @example
 * const result = await myService.doSomething("input");
 * console.log(result);
 */
declare const myService: {
  /** Does something useful */
  doSomething(input: string): Promise<string>;
};
export = myService;
```

3. Implement the service:

```typescript
// src/index.ts
const myService = {
  async doSomething(input: string) {
    return `Result: ${input}`;
  },
};
export default myService;
```

4. Add to workspace and MCP server dependencies.

## Programmatic Usage

```typescript
import { createRuntime } from "@ai-code-tool/runtime";

const runtime = createRuntime({
  services: ["@ai-code-tool/echo", "@ai-code-tool/filesystem"],
  timeout: 30000,
});

await runtime.initialize(process.cwd());

// Get tool definitions for AI
const tools = runtime.getToolDefinitions();

// Handle AI tool calls
const result = await runtime.handleToolCall("exec", {
  code: 'console.log(echo.reverse("Hello"))',
  services: ["echo"],
});
```

## Documentation

- [Concept](docs/concept.md) - Detailed concept and motivation
- [Specification](docs/spec.md) - Technical specification
- [Creating Services](docs/creating-services.md) - Developer guide for building services

## License

MIT
