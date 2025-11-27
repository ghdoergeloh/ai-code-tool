import type { ServiceLoader } from "../service-loader.js";
import type { Sandbox } from "../sandbox.js";
import type { ExecResult } from "../types.js";

/**
 * Tool for executing JavaScript code with service access.
 */
export class ExecTool {
  constructor(
    private serviceLoader: ServiceLoader,
    private sandbox: Sandbox
  ) {}

  /**
   * Executes JavaScript code with access to specified services.
   *
   * @param code - JavaScript code to execute
   * @param services - List of service short names to inject
   * @returns Execution result with output and optional error
   */
  async execute(code: string, services: string[]): Promise<ExecResult> {
    // Resolve services by short name
    const serviceMap = new Map<string, unknown>();

    for (const serviceName of services) {
      const service = this.serviceLoader.getServiceByShortName(serviceName);

      if (!service) {
        return {
          output: "",
          error: `Service not found: ${serviceName}. Use find_service to discover available services.`,
        };
      }

      serviceMap.set(service.shortName, service.module);
    }

    // Execute in sandbox
    return await this.sandbox.execute(code, serviceMap);
  }

  /**
   * Generates the tool description.
   */
  getToolDescription(): string {
    const services = this.serviceLoader.getAllServices();
    const serviceList = services
      .map((s) => `- ${s.shortName}`)
      .join("\n");

    return `Executes JavaScript code in a secure sandbox with access to specified services.

The code runs with top-level await support. Use console.log() to output results.

Available services:
${serviceList || "(no services loaded)"}

Parameters:
- code (string, required): JavaScript code to execute
- services (string[], required): List of service names to inject (use short names)

Example:
  exec({
    code: \`
      const repos = await github.listRepos("owner");
      for (const repo of repos) {
        console.log(repo.name);
      }
    \`,
    services: ["github"]
  })

Notes:
- Each execution starts with fresh state (no persistence between calls)
- Use find_service first to get type definitions and understand available methods
- Only console.log output is returned`;
  }

  /**
   * Returns the tool definition in a standard format.
   */
  getToolDefinition(): object {
    return {
      name: "exec",
      description: this.getToolDescription(),
      parameters: {
        type: "object",
        properties: {
          code: {
            type: "string",
            description: "JavaScript code to execute",
          },
          services: {
            type: "array",
            items: { type: "string" },
            description: "List of service short names to inject",
          },
        },
        required: ["code", "services"],
      },
    };
  }
}

/**
 * Creates an exec tool instance.
 */
export function createExecTool(
  serviceLoader: ServiceLoader,
  sandbox: Sandbox
): ExecTool {
  return new ExecTool(serviceLoader, sandbox);
}

