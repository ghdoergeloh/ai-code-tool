import * as fs from "fs";
import * as path from "path";
import { createRequire } from "module";
import { fileURLToPath } from "url";
import type {
  LoadedService,
  ServicePackageConfig,
  KeywordEntry,
} from "./types.js";

interface PackageJson {
  name: string;
  aiCodeTool?: ServicePackageConfig;
}

/**
 * Loads and indexes services for the runtime.
 */
export class ServiceLoader {
  private services: Map<string, LoadedService> = new Map();
  private keywordIndex: Map<string, Set<string>> = new Map();

  /**
   * Loads a service from its package name.
   *
   * @param packageName - The npm package name (e.g., "@ai-code-tool/github")
   * @param basePath - Base path to resolve the package from
   */
  async loadService(packageName: string, basePath: string): Promise<void> {
    // Resolve the package path
    const packagePath = await this.resolvePackagePath(packageName, basePath);

    if (!packagePath) {
      throw new Error(`Could not resolve package: ${packageName}`);
    }

    // Read package.json
    const packageJsonPath = path.join(packagePath, "package.json");
    if (!fs.existsSync(packageJsonPath)) {
      throw new Error(`No package.json found at: ${packageJsonPath}`);
    }

    const packageJson: PackageJson = JSON.parse(
      fs.readFileSync(packageJsonPath, "utf-8")
    );

    // Check for aiCodeTool config
    if (!packageJson.aiCodeTool) {
      throw new Error(
        `Package ${packageName} does not have aiCodeTool configuration`
      );
    }

    const config = packageJson.aiCodeTool;

    // Read type definitions
    const typesPath = path.join(packagePath, config.types);
    if (!fs.existsSync(typesPath)) {
      throw new Error(`Types file not found: ${typesPath}`);
    }
    const typeDefinition = fs.readFileSync(typesPath, "utf-8");

    // Load the module
    const modulePath = path.join(packagePath, config.main);
    if (!fs.existsSync(modulePath)) {
      throw new Error(`Module file not found: ${modulePath}`);
    }

    // Dynamic import with file:// URL for cross-platform compatibility
    const moduleUrl = new URL(`file://${modulePath}`).href;
    const module = await import(moduleUrl);
    const exportedModule = module.default || module;

    // Extract short name from package name
    const shortName = this.getShortName(packageName);

    const loadedService: LoadedService = {
      name: packageName,
      shortName,
      keywords: config.keywords,
      typeDefinition,
      modulePath,
      module: exportedModule,
    };

    // Store service
    this.services.set(packageName, loadedService);

    // Index keywords
    for (const keyword of config.keywords) {
      const lowerKeyword = keyword.toLowerCase();
      if (!this.keywordIndex.has(lowerKeyword)) {
        this.keywordIndex.set(lowerKeyword, new Set());
      }
      this.keywordIndex.get(lowerKeyword)!.add(packageName);
    }
  }

  /**
   * Gets the short name from a package name.
   * "@ai-code-tool/github" -> "github"
   * "my-service" -> "my-service"
   */
  private getShortName(packageName: string): string {
    // Handle scoped packages
    if (packageName.startsWith("@")) {
      const parts = packageName.split("/");
      return parts[parts.length - 1];
    }
    return packageName;
  }

  /**
   * Resolves a package path using multiple strategies.
   */
  private async resolvePackagePath(
    packageName: string,
    basePath: string
  ): Promise<string | null> {
    // Strategy 1: Direct node_modules lookup
    const nodeModulesPath = path.join(basePath, "node_modules", packageName);
    if (fs.existsSync(nodeModulesPath)) {
      // Follow symlink if it's a symlink (pnpm workspaces)
      const realPath = fs.realpathSync(nodeModulesPath);
      return realPath;
    }

    // Strategy 2: Use createRequire for ESM compatibility
    try {
      const require = createRequire(path.join(basePath, "package.json"));
      const resolved = require.resolve(`${packageName}/package.json`);
      return path.dirname(resolved);
    } catch {
      // Continue to next strategy
    }

    // Strategy 3: Try import.meta.resolve if available
    try {
      const resolved = await import.meta.resolve?.(
        `${packageName}/package.json`,
        `file://${basePath}/`
      );
      if (resolved) {
        return path.dirname(fileURLToPath(resolved));
      }
    } catch {
      // Continue to next strategy
    }

    // Strategy 4: Walk up directory tree looking for node_modules
    let currentPath = basePath;
    while (currentPath !== path.dirname(currentPath)) {
      const nmPath = path.join(currentPath, "node_modules", packageName);
      if (fs.existsSync(nmPath)) {
        return fs.realpathSync(nmPath);
      }
      currentPath = path.dirname(currentPath);
    }

    return null;
  }

  /**
   * Finds services matching a keyword.
   *
   * @param keyword - Keyword to search for
   * @returns Array of matching services
   */
  findByKeyword(keyword: string): LoadedService[] {
    const lowerKeyword = keyword.toLowerCase();
    const results: LoadedService[] = [];

    // Exact match
    const exactMatches = this.keywordIndex.get(lowerKeyword);
    if (exactMatches) {
      for (const packageName of exactMatches) {
        const service = this.services.get(packageName);
        if (service) {
          results.push(service);
        }
      }
    }

    // Partial match (if no exact matches)
    if (results.length === 0) {
      for (const [indexKeyword, packageNames] of this.keywordIndex) {
        if (indexKeyword.includes(lowerKeyword)) {
          for (const packageName of packageNames) {
            const service = this.services.get(packageName);
            if (service && !results.includes(service)) {
              results.push(service);
            }
          }
        }
      }
    }

    return results;
  }

  /**
   * Gets a service by package name.
   */
  getService(packageName: string): LoadedService | undefined {
    return this.services.get(packageName);
  }

  /**
   * Gets a service by short name.
   */
  getServiceByShortName(shortName: string): LoadedService | undefined {
    for (const service of this.services.values()) {
      if (service.shortName === shortName) {
        return service;
      }
    }
    return undefined;
  }

  /**
   * Gets all loaded services.
   */
  getAllServices(): LoadedService[] {
    return Array.from(this.services.values());
  }

  /**
   * Gets keyword statistics for tool description.
   */
  getKeywordStats(): KeywordEntry[] {
    const entries: KeywordEntry[] = [];

    for (const [keyword, packageNames] of this.keywordIndex) {
      entries.push({
        keyword,
        count: packageNames.size,
        serviceNames: Array.from(packageNames),
      });
    }

    // Sort by keyword alphabetically
    return entries.sort((a, b) => a.keyword.localeCompare(b.keyword));
  }
}

/**
 * Creates a new service loader instance.
 */
export function createServiceLoader(): ServiceLoader {
  return new ServiceLoader();
}
