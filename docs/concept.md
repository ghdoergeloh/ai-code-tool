# AI Code Tool

An efficient alternative to MCP (Model Context Protocol) for interaction between AI models and external services.

## Motivation

MCP often requires many individual tool calls for complex tasks. Each tool call costs tokens – both for the request and the response. For iterative tasks like "list all repositories of an organization and show the latest commits," dozens of tool calls can quickly accumulate.

**AI Code Tool** solves this problem by allowing the AI to write JavaScript code that executes multiple operations in a single call. The AI can:

- Use variables to store intermediate results
- Use loops to iterate over data
- Use conditions to implement logic
- Reduce results to the essentials (via `console.log`)

## Concept

### Services Instead of Tools

Instead of defining many individual tools, **Services** are provided. A service conceptually corresponds to an MCP server (e.g., GitHub, GitLab, Database, Browser), but is implemented as a regular Node.js module.

A service consists of:

- **JavaScript Module**: The actual implementation
- **TypeScript Definitions**: `.d.ts` file with JSDoc documentation
- **Keywords**: Search terms for service discovery

### Two Base Tools

The AI receives only two basic tools:

#### 1. `find_service`

Searches for services by keywords and returns the TypeScript definitions.

```
find_service("github")
→ Returns github.d.ts with all available methods and documentation

find_service("git")
→ Returns all services with the keyword "git" (e.g., github.d.ts, gitlab.d.ts)
```

The tool description includes a list of all available keywords with the number of associated services, so the AI can search specifically and doesn't load unnecessary services.

#### 2. `exec`

Executes JavaScript code in a secure sandbox. The AI specifies which services it wants to use, and these are automatically provided as global variables.

```javascript
// Example: List all members of a GitHub organization
const org = await github.getOrg("acme");
for (const member of org.members) {
  console.log(`${member.name} (${member.email})`);
}
```

The output from `console.log` is returned to the AI as the result.

## Architecture

### Service Package Structure

A service is a regular npm package with additional metadata:

```json
{
  "name": "@ai-code-tool/github",
  "aiCodeTool": {
    "keywords": ["github", "git", "repository", "pr", "issues"],
    "types": "./types/index.d.ts",
    "main": "./dist/index.js"
  }
}
```

### Service Stack

A custom service stack is defined as a Node package:

```
my-ai-tools/
├── package.json          # Dependencies on Runtime + Services
├── config.ts             # Service registration
└── node_modules/
    ├── @ai-code-tool/runtime
    ├── @ai-code-tool/github
    └── @ai-code-tool/filesystem
```

### Execution Environment

Code is executed in a sandbox (Node.js `vm` module) that:

- Uses a separate JavaScript context
- Only provides explicitly allowed globals
- Offers timeout protection against infinite loops
- Can only use explicitly allowed services

Note: For production environments with untrusted code, additional security measures should be taken (e.g., separate processes/containers).

## Technical Decisions

| Aspect             | Decision                                             |
| ------------------ | ---------------------------------------------------- |
| **Async/Await**    | Top-level `await` is supported                       |
| **State**          | Each `exec` call starts with fresh state             |
| **Output**         | `console.log` is captured and returned               |
| **Authentication** | Services read credentials from environment variables |
| **Versioning**     | No special versioning – standard npm semantics       |

## Example Workflow

**1. AI receives a task:**

> "List all open PRs in the repository acme/webapp and show which ones are older than 7 days"

**2. AI searches for the appropriate service:**

```
find_service("github")
```

**3. AI receives TypeScript definitions:**

```typescript
declare const github: {
  /**
   * Lists all pull requests of a repository
   * @param owner - Repository owner
   * @param repo - Repository name
   * @param state - Filter: 'open' | 'closed' | 'all'
   */
  listPullRequests(
    owner: string,
    repo: string,
    state?: string
  ): Promise<PullRequest[]>;
  // ...
};
```

**4. AI writes and executes code:**

```javascript
const prs = await github.listPullRequests("acme", "webapp", "open");
const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;

for (const pr of prs) {
  const age = Date.now() - new Date(pr.createdAt).getTime();
  const days = Math.floor(age / (24 * 60 * 60 * 1000));

  if (age > sevenDaysAgo) {
    console.log(`#${pr.number}: ${pr.title} (${days} days old)`);
  }
}
```

**5. AI receives result:**

```
#142: Fix login bug (12 days old)
#138: Update dependencies (9 days old)
```

## Advantages over MCP

| MCP                              | AI Code Tool                       |
| -------------------------------- | ---------------------------------- |
| 1 tool call per operation        | Any number of operations per exec  |
| No state between calls           | Variables within an exec           |
| Many tool definitions in context | Only load required services        |
| Simple sequential logic          | Loops, conditions, transformations |
| Complete data as response        | Filtered output via console.log    |
