import vm from "vm";
import type { ExecResult } from "./types.js";

export interface SandboxOptions {
  /** Execution timeout in milliseconds */
  timeout: number;
  /** Memory limit in megabytes (not enforced in vm module) */
  memoryLimit: number;
}

const DEFAULT_OPTIONS: SandboxOptions = {
  timeout: 30000,
  memoryLimit: 128,
};

/**
 * Creates a sandbox for JavaScript code execution using Node.js vm module.
 * Note: This provides isolation but not the same security guarantees as isolated-vm.
 * For production use, consider using isolated-vm with proper async handling.
 */
export class Sandbox {
  private options: SandboxOptions;

  constructor(options: Partial<SandboxOptions> = {}) {
    this.options = { ...DEFAULT_OPTIONS, ...options };
  }

  /**
   * Executes JavaScript code in a sandboxed environment.
   *
   * @param code - JavaScript code to execute
   * @param services - Map of service name to service module
   * @returns Execution result with output and optional error
   */
  async execute(
    code: string,
    services: Map<string, unknown>
  ): Promise<ExecResult> {
    // Captured console output
    const logs: string[] = [];

    // Create console proxy
    const consoleProxy = {
      log: (...args: unknown[]) => {
        logs.push(this.formatArgs(args));
      },
      info: (...args: unknown[]) => {
        logs.push(this.formatArgs(args));
      },
      warn: (...args: unknown[]) => {
        logs.push("[WARN] " + this.formatArgs(args));
      },
      error: (...args: unknown[]) => {
        logs.push("[ERROR] " + this.formatArgs(args));
      },
    };

    // Build sandbox context
    const sandbox: Record<string, unknown> = {
      console: consoleProxy,
      JSON,
      Date,
      Math,
      Array,
      Object,
      String,
      Number,
      Boolean,
      Promise,
      setTimeout,
      clearTimeout,
      setInterval,
      clearInterval,
    };

    // Add services to sandbox
    for (const [name, service] of services) {
      sandbox[name] = service;
    }

    // Create context
    const context = vm.createContext(sandbox);

    // Wrap code in async IIFE
    const wrappedCode = `
      (async () => {
        ${code}
      })();
    `;

    try {
      // Compile and run
      const script = new vm.Script(wrappedCode, {
        filename: "sandbox.js",
      });

      const result = script.runInContext(context, {
        timeout: this.options.timeout,
      });

      // If result is a promise, await it
      if (result && typeof result.then === "function") {
        await result;
      }

      return {
        output: logs.join("\n"),
      };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);

      // Check for timeout
      if (errorMessage.includes("Script execution timed out")) {
        return {
          output: logs.join("\n"),
          error: `Execution timeout: exceeded ${this.options.timeout}ms`,
        };
      }

      return {
        output: logs.join("\n"),
        error: errorMessage,
      };
    }
  }

  /**
   * Formats console arguments to a string.
   */
  private formatArgs(args: unknown[]): string {
    return args
      .map((arg) => {
        if (typeof arg === "object") {
          try {
            return JSON.stringify(arg, null, 2);
          } catch {
            return String(arg);
          }
        }
        return String(arg);
      })
      .join(" ");
  }
}

/**
 * Creates a new sandbox instance.
 */
export function createSandbox(options?: Partial<SandboxOptions>): Sandbox {
  return new Sandbox(options);
}
