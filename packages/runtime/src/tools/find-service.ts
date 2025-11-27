import type { ServiceLoader } from "../service-loader.js";
import type { FindServiceResult } from "../types.js";

/**
 * Tool for finding services by keyword.
 */
export class FindServiceTool {
  constructor(private serviceLoader: ServiceLoader) {}

  /**
   * Searches for services matching a keyword and returns their type definitions.
   *
   * @param keyword - Keyword to search for
   * @returns Services matching the keyword with their type definitions
   */
  execute(keyword: string): FindServiceResult {
    const services = this.serviceLoader.findByKeyword(keyword);

    return {
      services: services.map((service) => ({
        name: service.name,
        keywords: service.keywords,
        types: service.typeDefinition,
      })),
    };
  }

  /**
   * Generates the tool description including available keywords.
   */
  getToolDescription(): string {
    const stats = this.serviceLoader.getKeywordStats();

    const keywordList = stats
      .map((entry) => `- ${entry.keyword} (${entry.count} service${entry.count > 1 ? "s" : ""})`)
      .join("\n");

    return `Searches for services by keyword. Returns TypeScript definitions for matching services.

Use this tool to discover available services before using \`exec\` to run code.

Available keywords:
${keywordList}

Note: Load only the services you need to minimize token usage. Each service's type definition contains JSDoc documentation explaining available methods.

Parameters:
- keyword (string, required): The keyword to search for

Example:
  find_service("github")
  → Returns type definitions for GitHub service

  find_service("git")
  → Returns type definitions for all services with "git" keyword`;
  }

  /**
   * Returns the tool definition in a standard format.
   */
  getToolDefinition(): object {
    return {
      name: "find_service",
      description: this.getToolDescription(),
      parameters: {
        type: "object",
        properties: {
          keyword: {
            type: "string",
            description: "Keyword to search for services",
          },
        },
        required: ["keyword"],
      },
    };
  }
}

/**
 * Creates a find_service tool instance.
 */
export function createFindServiceTool(
  serviceLoader: ServiceLoader
): FindServiceTool {
  return new FindServiceTool(serviceLoader);
}

