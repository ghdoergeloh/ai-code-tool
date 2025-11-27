/**
 * Configuration for a service package in package.json
 */
export interface ServicePackageConfig {
  /** Keywords for service discovery */
  keywords: string[];
  /** Path to TypeScript definition file */
  types: string;
  /** Path to JavaScript implementation */
  main: string;
}

/**
 * Loaded service information
 */
export interface LoadedService {
  /** Package name (e.g., "@ai-code-tool/github") */
  name: string;
  /** Short name for injection (e.g., "github") */
  shortName: string;
  /** Keywords for discovery */
  keywords: string[];
  /** Content of the .d.ts file */
  typeDefinition: string;
  /** Path to the implementation module */
  modulePath: string;
  /** The loaded module */
  module: unknown;
}

/**
 * Result from find_service
 */
export interface FindServiceResult {
  services: Array<{
    name: string;
    keywords: string[];
    types: string;
  }>;
}

/**
 * Result from exec
 */
export interface ExecResult {
  /** Captured console.log output */
  output: string;
  /** Error message if execution failed */
  error?: string;
}

/**
 * Runtime configuration
 */
export interface RuntimeConfig {
  /** Execution timeout in milliseconds (default: 30000) */
  timeout?: number;
  /** Memory limit in megabytes (default: 128) */
  memoryLimit?: number;
  /** Service package names to load */
  services: string[];
}

/**
 * Keyword index entry
 */
export interface KeywordEntry {
  keyword: string;
  count: number;
  serviceNames: string[];
}

