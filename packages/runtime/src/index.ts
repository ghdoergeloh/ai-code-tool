import { createSandbox, Sandbox, SandboxOptions } from "./sandbox.js";
import { createServiceLoader, ServiceLoader } from "./service-loader.js";
import { createFindServiceTool, FindServiceTool } from "./tools/find-service.js";
import { createExecTool, ExecTool } from "./tools/exec.js";
import type {
  RuntimeConfig,
  ExecResult,
  FindServiceResult,
  LoadedService,
  KeywordEntry,
} from "./types.js";

export type {
  RuntimeConfig,
  ExecResult,
  FindServiceResult,
  LoadedService,
  KeywordEntry,
  SandboxOptions,
};

export {
  Sandbox,
  createSandbox,
  ServiceLoader,
  createServiceLoader,
  FindServiceTool,
  createFindServiceTool,
  ExecTool,
  createExecTool,
};

/**
 * The main runtime instance that provides access to tools and services.
 */
export class Runtime {
  private sandbox: Sandbox;
  private serviceLoader: ServiceLoader;
  private findServiceTool: FindServiceTool;
  private execTool: ExecTool;
  private initialized = false;

  constructor(private config: RuntimeConfig) {
    this.sandbox = createSandbox({
      timeout: config.timeout,
      memoryLimit: config.memoryLimit,
    });
    this.serviceLoader = createServiceLoader();
    this.findServiceTool = createFindServiceTool(this.serviceLoader);
    this.execTool = createExecTool(this.serviceLoader, this.sandbox);
  }

  /**
   * Initializes the runtime by loading all configured services.
   *
   * @param basePath - Base path for resolving packages (usually process.cwd())
   */
  async initialize(basePath: string): Promise<void> {
    for (const serviceName of this.config.services) {
      await this.serviceLoader.loadService(serviceName, basePath);
    }
    this.initialized = true;
  }

  /**
   * Checks if the runtime is initialized.
   */
  private ensureInitialized(): void {
    if (!this.initialized) {
      throw new Error(
        "Runtime not initialized. Call initialize() before using tools."
      );
    }
  }

  /**
   * Executes the find_service tool.
   */
  findService(keyword: string): FindServiceResult {
    this.ensureInitialized();
    return this.findServiceTool.execute(keyword);
  }

  /**
   * Executes the exec tool.
   */
  async exec(code: string, services: string[]): Promise<ExecResult> {
    this.ensureInitialized();
    return await this.execTool.execute(code, services);
  }

  /**
   * Gets all tool definitions for providing to an AI model.
   */
  getToolDefinitions(): object[] {
    return [
      this.findServiceTool.getToolDefinition(),
      this.execTool.getToolDefinition(),
    ];
  }

  /**
   * Gets keyword statistics.
   */
  getKeywordStats(): KeywordEntry[] {
    return this.serviceLoader.getKeywordStats();
  }

  /**
   * Gets all loaded services.
   */
  getLoadedServices(): LoadedService[] {
    return this.serviceLoader.getAllServices();
  }

  /**
   * Handles a tool call from an AI model.
   *
   * @param toolName - Name of the tool to execute
   * @param args - Arguments for the tool
   * @returns Tool result
   */
  async handleToolCall(
    toolName: string,
    args: Record<string, unknown>
  ): Promise<unknown> {
    this.ensureInitialized();

    switch (toolName) {
      case "find_service":
        return this.findService(args.keyword as string);

      case "exec":
        return await this.exec(
          args.code as string,
          args.services as string[]
        );

      default:
        throw new Error(`Unknown tool: ${toolName}`);
    }
  }
}

/**
 * Creates a new runtime instance.
 *
 * @param config - Runtime configuration
 * @returns Runtime instance (call initialize() before use)
 *
 * @example
 * const runtime = createRuntime({
 *   services: ['@ai-code-tool/echo', '@ai-code-tool/filesystem'],
 *   timeout: 30000,
 * });
 *
 * await runtime.initialize(process.cwd());
 *
 * // Get tool definitions for AI
 * const tools = runtime.getToolDefinitions();
 *
 * // Execute a tool call
 * const result = await runtime.handleToolCall('find_service', { keyword: 'echo' });
 */
export function createRuntime(config: RuntimeConfig): Runtime {
  return new Runtime(config);
}

