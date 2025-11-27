#!/usr/bin/env node

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { createRuntime } from "@ai-code-tool/runtime";
import { fileURLToPath } from "url";
import * as path from "path";

// Get the directory of this file (for resolving workspace packages)
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const packageDir = path.resolve(__dirname, "..");

// Create runtime with services
const runtime = createRuntime({
  services: ["@ai-code-tool/echo", "@ai-code-tool/filesystem"],
  timeout: 30000,
});

// Initialize runtime from the mcp-server package directory (has workspace links)
await runtime.initialize(packageDir);

// Create MCP server
const server = new Server(
  {
    name: "ai-code-tool",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// List available tools
server.setRequestHandler(ListToolsRequestSchema, async () => {
  const keywordStats = runtime.getKeywordStats();
  const keywordList = keywordStats
    .map((k) => `${k.keyword} (${k.count})`)
    .join(", ");

  return {
    tools: [
      {
        name: "find_service",
        description: `Search for services by keyword. Returns TypeScript definitions.

Available keywords: ${keywordList}

Use this to discover services before using exec.`,
        inputSchema: {
          type: "object" as const,
          properties: {
            keyword: {
              type: "string",
              description: "Keyword to search for",
            },
          },
          required: ["keyword"],
        },
      },
      {
        name: "exec",
        description: `Execute JavaScript code with access to services.

The code runs with top-level await support. Use console.log() for output.
Use find_service first to discover available methods.

Example:
  const result = await echo.reverse("Hello");
  console.log(result);`,
        inputSchema: {
          type: "object" as const,
          properties: {
            code: {
              type: "string",
              description: "JavaScript code to execute",
            },
            services: {
              type: "array",
              items: { type: "string" },
              description:
                "Service names to inject (e.g., ['echo', 'filesystem'])",
            },
          },
          required: ["code", "services"],
        },
      },
    ],
  };
});

// Handle tool calls
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    if (name === "find_service") {
      const result = runtime.findService(args?.keyword as string);
      return {
        content: [
          {
            type: "text" as const,
            text: result.services
              .map(
                (s) =>
                  `## ${s.name}\nKeywords: ${s.keywords.join(
                    ", "
                  )}\n\n\`\`\`typescript\n${s.types}\n\`\`\``
              )
              .join("\n\n---\n\n"),
          },
        ],
      };
    }

    if (name === "exec") {
      const result = await runtime.exec(
        args?.code as string,
        args?.services as string[]
      );

      if (result.error) {
        return {
          content: [
            {
              type: "text" as const,
              text: `Error: ${result.error}\n\nOutput:\n${result.output}`,
            },
          ],
          isError: true,
        };
      }

      return {
        content: [
          {
            type: "text" as const,
            text: result.output || "(no output)",
          },
        ],
      };
    }

    return {
      content: [{ type: "text" as const, text: `Unknown tool: ${name}` }],
      isError: true,
    };
  } catch (error) {
    return {
      content: [
        {
          type: "text" as const,
          text: `Error: ${
            error instanceof Error ? error.message : String(error)
          }`,
        },
      ],
      isError: true,
    };
  }
});

// Start server
const transport = new StdioServerTransport();
await server.connect(transport);

console.error("AI Code Tool MCP Server running...");
