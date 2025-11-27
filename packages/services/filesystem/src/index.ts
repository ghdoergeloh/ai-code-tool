import * as fs from "fs/promises";
import * as path from "path";

/**
 * Get base directory from environment or use current working directory.
 */
function getBaseDir(): string {
  return process.env.AI_CODE_TOOL_FS_BASE || process.cwd();
}

/**
 * Resolves a path relative to the base directory.
 * Prevents path traversal attacks.
 */
function resolvePath(filePath: string): string {
  const baseDir = getBaseDir();
  const resolved = path.resolve(baseDir, filePath);

  // Ensure the resolved path is within the base directory
  if (!resolved.startsWith(baseDir)) {
    throw new Error("Path traversal not allowed");
  }

  return resolved;
}

/**
 * Directory entry returned by listDir.
 */
export interface DirEntry {
  /** File or directory name */
  name: string;
  /** Type: "file" or "directory" */
  type: "file" | "directory";
  /** File size in bytes (0 for directories) */
  size: number;
  /** Last modified timestamp (ISO string) */
  modified: string;
}

/**
 * File or directory information returned by stat.
 */
export interface FileInfo {
  /** File or directory name */
  name: string;
  /** Type: "file" or "directory" */
  type: "file" | "directory";
  /** Size in bytes */
  size: number;
  /** Last modified timestamp (ISO string) */
  modified: string;
  /** Creation timestamp (ISO string) */
  created: string;
}

/**
 * Filesystem Service - File and directory operations.
 *
 * This service provides methods to read, write, and list files and directories.
 * All paths are relative to the configured base directory.
 *
 * @example
 * // Read a file
 * const content = await filesystem.readFile("config.json");
 * console.log(content);
 *
 * @example
 * // List directory contents
 * const files = await filesystem.listDir("src");
 * for (const file of files) {
 *   console.log(`${file.name} (${file.type})`);
 * }
 */
const filesystemService = {
  /**
   * Reads the content of a file.
   * @param filePath - Path to the file (relative to base directory)
   * @returns The file content as a string
   * @throws Error if file does not exist or cannot be read
   *
   * @example
   * const content = await filesystem.readFile("package.json");
   * const pkg = JSON.parse(content);
   * console.log(pkg.name);
   */
  async readFile(filePath: string): Promise<string> {
    const resolved = resolvePath(filePath);
    return await fs.readFile(resolved, "utf-8");
  },

  /**
   * Writes content to a file. Creates the file if it doesn't exist.
   * @param filePath - Path to the file (relative to base directory)
   * @param content - Content to write
   * @throws Error if file cannot be written
   *
   * @example
   * await filesystem.writeFile("output.txt", "Hello, World!");
   */
  async writeFile(filePath: string, content: string): Promise<void> {
    const resolved = resolvePath(filePath);
    await fs.mkdir(path.dirname(resolved), { recursive: true });
    await fs.writeFile(resolved, content, "utf-8");
  },

  /**
   * Appends content to a file. Creates the file if it doesn't exist.
   * @param filePath - Path to the file (relative to base directory)
   * @param content - Content to append
   *
   * @example
   * await filesystem.appendFile("log.txt", "New log entry\n");
   */
  async appendFile(filePath: string, content: string): Promise<void> {
    const resolved = resolvePath(filePath);
    await fs.mkdir(path.dirname(resolved), { recursive: true });
    await fs.appendFile(resolved, content, "utf-8");
  },

  /**
   * Checks if a file or directory exists.
   * @param filePath - Path to check
   * @returns true if the path exists
   *
   * @example
   * if (await filesystem.exists("config.json")) {
   *   console.log("Config file found");
   * }
   */
  async exists(filePath: string): Promise<boolean> {
    try {
      const resolved = resolvePath(filePath);
      await fs.access(resolved);
      return true;
    } catch {
      return false;
    }
  },

  /**
   * Deletes a file.
   * @param filePath - Path to the file to delete
   * @throws Error if file does not exist or cannot be deleted
   *
   * @example
   * await filesystem.deleteFile("temp.txt");
   */
  async deleteFile(filePath: string): Promise<void> {
    const resolved = resolvePath(filePath);
    await fs.unlink(resolved);
  },

  /**
   * Lists contents of a directory.
   * @param dirPath - Path to the directory (relative to base directory)
   * @returns Array of directory entries
   * @throws Error if directory does not exist
   *
   * @example
   * const entries = await filesystem.listDir("src");
   * for (const entry of entries) {
   *   const icon = entry.type === "directory" ? "📁" : "📄";
   *   console.log(`${icon} ${entry.name}`);
   * }
   */
  async listDir(dirPath: string): Promise<DirEntry[]> {
    const resolved = resolvePath(dirPath);
    const entries = await fs.readdir(resolved, { withFileTypes: true });

    const results: DirEntry[] = [];

    for (const entry of entries) {
      const entryPath = path.join(resolved, entry.name);
      const stat = await fs.stat(entryPath);

      results.push({
        name: entry.name,
        type: entry.isDirectory() ? "directory" : "file",
        size: stat.size,
        modified: stat.mtime.toISOString(),
      });
    }

    return results;
  },

  /**
   * Creates a directory. Creates parent directories if needed.
   * @param dirPath - Path to the directory to create
   *
   * @example
   * await filesystem.mkdir("output/reports/2024");
   */
  async mkdir(dirPath: string): Promise<void> {
    const resolved = resolvePath(dirPath);
    await fs.mkdir(resolved, { recursive: true });
  },

  /**
   * Gets information about a file or directory.
   * @param filePath - Path to the file or directory
   * @returns File/directory information
   *
   * @example
   * const info = await filesystem.stat("package.json");
   * console.log(`Size: ${info.size} bytes`);
   * console.log(`Modified: ${info.modified}`);
   */
  async stat(filePath: string): Promise<FileInfo> {
    const resolved = resolvePath(filePath);
    const stat = await fs.stat(resolved);

    return {
      name: path.basename(resolved),
      type: stat.isDirectory() ? "directory" : "file",
      size: stat.size,
      modified: stat.mtime.toISOString(),
      created: stat.birthtime.toISOString(),
    };
  },

  /**
   * Copies a file.
   * @param source - Source file path
   * @param destination - Destination file path
   *
   * @example
   * await filesystem.copyFile("template.txt", "output.txt");
   */
  async copyFile(source: string, destination: string): Promise<void> {
    const resolvedSource = resolvePath(source);
    const resolvedDest = resolvePath(destination);
    await fs.mkdir(path.dirname(resolvedDest), { recursive: true });
    await fs.copyFile(resolvedSource, resolvedDest);
  },

  /**
   * Moves/renames a file.
   * @param source - Source file path
   * @param destination - Destination file path
   *
   * @example
   * await filesystem.moveFile("old-name.txt", "new-name.txt");
   */
  async moveFile(source: string, destination: string): Promise<void> {
    const resolvedSource = resolvePath(source);
    const resolvedDest = resolvePath(destination);
    await fs.mkdir(path.dirname(resolvedDest), { recursive: true });
    await fs.rename(resolvedSource, resolvedDest);
  },
};

export default filesystemService;
