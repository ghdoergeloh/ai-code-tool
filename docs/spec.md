# AI Code Tool Specification

Version: 1.0.0

## Overview

AI Code Tool is a standard for efficient AI-to-service communication via code execution. Instead of multiple tool calls, AI models write JavaScript code that executes in a secure sandbox with access to registered services.

## Service Package Structure

A service is a standard npm package with an `aiCodeTool` field for keywords:

```json
{
  "name": "@my-scope/my-service",
  "version": "1.0.0",
  "type": "module",
  "main": "dist/index.js",
  "types": "dist/index.d.ts",
  "aiCodeTool": ["keyword1", "keyword2", "keyword3"]
}
```

### Fields

| Field        | Type       | Description                                          |
| ------------ | ---------- | ---------------------------------------------------- |
| `main`       | `string`   | Standard npm field - path to JavaScript entry point  |
| `types`      | `string`   | Standard npm field - path to TypeScript declarations |
| `aiCodeTool` | `string[]` | Keywords for service discovery (identifies service)  |

The `aiCodeTool` field serves two purposes:
1. Identifies the package as an AI Code Tool service
2. Provides keywords for `find_service` discovery

### TypeScript Declarations

TypeScript declarations are generated from source with `declaration: true` in tsconfig.
JSDoc comments in source are preserved and shown to AI models:

```typescript
/**
 * Service description here.
 *
 * @example
 * const result = await myService.doSomething("input");
 * console.log(result);
 */
declare const myService: {
  /**
   * Method description.
   * @param input - Parameter description
   * @returns Description of return value
   */
  doSomething(input: string): Promise<string>;

  /**
   * Another method.
   */
  anotherMethod(): void;
};

export = myService;
```

### JavaScript Implementation

The implementation exports an object matching the type definitions:

```javascript
module.exports = {
  async doSomething(input) {
    // Implementation
    return result;
  },

  anotherMethod() {
    // Implementation
  },
};
```

## Tools

### find_service

Searches for services by keyword and returns their TypeScript definitions.

#### Parameters

| Name      | Type     | Required | Description           |
| --------- | -------- | -------- | --------------------- |
| `keyword` | `string` | Yes      | Keyword to search for |

#### Returns

```typescript
interface FindServiceResult {
  services: Array<{
    name: string; // Package name
    keywords: string[]; // All keywords
    types: string; // Content of .d.ts file
  }>;
}
```

#### Tool Description Template

The `find_service` tool description should include available keywords with counts:

```
Searches for services by keyword. Returns TypeScript definitions for matching services.

Available keywords:
- github (1 service)
- git (2 services)
- filesystem (1 service)
- files (1 service)
- database (1 service)
- sql (1 service)

Note: Load only the services you need to minimize token usage.
```

### exec

Executes JavaScript code in a secure sandbox with access to specified services.

#### Parameters

| Name       | Type       | Required | Description                     |
| ---------- | ---------- | -------- | ------------------------------- |
| `code`     | `string`   | Yes      | JavaScript code to execute      |
| `services` | `string[]` | Yes      | List of service names to inject |

#### Returns

```typescript
interface ExecResult {
  output: string; // Captured console.log output
  error?: string; // Error message if execution failed
}
```

#### Execution Environment

- **Top-level await**: Supported
- **Timeout**: Configurable (default: 30 seconds)
- **Memory limit**: Configurable (default: 128 MB)
- **State**: Fresh for each execution (no persistence between calls)
- **Available globals**: `console`, `JSON`, `Date`, `Math`, `Array`, `Object`, `String`, `Number`, `Boolean`, `Promise`, `setTimeout`, `clearTimeout`

#### Service Injection

Services are injected as global variables matching their package name (without scope):

```javascript
// For service "@ai-code-tool/github", inject as "github"
const repos = await github.listRepos("owner");
```

## Runtime Configuration

The runtime is configured via a configuration file:

```typescript
// config.ts
import { createRuntime } from "@ai-code-tool/runtime";

export default createRuntime({
  // Timeout for code execution (ms)
  timeout: 30000,

  // Memory limit (bytes)
  memoryLimit: 128 * 1024 * 1024,

  // Services to load (package names)
  services: ["@ai-code-tool/echo", "@ai-code-tool/filesystem"],
});
```

## Security Considerations

### Sandbox Isolation

The current implementation uses Node.js `vm` module which provides:

- Separate JavaScript context for code execution
- Controlled access to globals (only explicitly provided)
- Timeout protection against infinite loops

Note: The `vm` module does NOT provide complete security isolation. For production deployments with untrusted code, consider:

- Using `isolated-vm` with proper async handling
- Running in separate processes/containers
- Additional input validation and output sanitization

### Service Trust Model

- Services are trusted code that runs with full Node.js capabilities
- Only install services from trusted sources
- Services should validate all inputs from AI-generated code
- Services should implement appropriate rate limiting

## Error Handling

### Execution Errors

Errors during code execution are caught and returned:

```typescript
{
  output: "",
  error: "ReferenceError: undefinedVar is not defined\n    at <code>:3:1"
}
```

### Timeout Errors

```typescript
{
  output: "partial output before timeout...",
  error: "Execution timeout: exceeded 30000ms"
}
```

### Service Errors

Service methods should throw descriptive errors:

```javascript
// In service implementation
async function getRepo(owner, name) {
  const response = await fetch(`https://api.github.com/repos/${owner}/${name}`);
  if (!response.ok) {
    throw new Error(
      `GitHub API error: ${response.status} ${response.statusText}`
    );
  }
  return response.json();
}
```

## Versioning

This specification follows semantic versioning:

- **Major**: Breaking changes to tool interfaces or service format
- **Minor**: New features, backward compatible
- **Patch**: Bug fixes, documentation updates
