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

interface DirEntry {
  name: string;
  type: "file" | "directory";
  size: number;
  modified: string;
}

const filesystemService = {
  /**
   * Reads the content of a file.
   */
  async readFile(filePath: string): Promise<string> {
    const resolved = resolvePath(filePath);
    return await fs.readFile(resolved, "utf-8");
  },

  /**
   * Writes content to a file.
   */
  async writeFile(filePath: string, content: string): Promise<void> {
    const resolved = resolvePath(filePath);
    // Ensure parent directory exists
    await fs.mkdir(path.dirname(resolved), { recursive: true });
    await fs.writeFile(resolved, content, "utf-8");
  },

  /**
   * Appends content to a file.
   */
  async appendFile(filePath: string, content: string): Promise<void> {
    const resolved = resolvePath(filePath);
    await fs.mkdir(path.dirname(resolved), { recursive: true });
    await fs.appendFile(resolved, content, "utf-8");
  },

  /**
   * Checks if a file or directory exists.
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
   */
  async deleteFile(filePath: string): Promise<void> {
    const resolved = resolvePath(filePath);
    await fs.unlink(resolved);
  },

  /**
   * Lists contents of a directory.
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
   * Creates a directory.
   */
  async mkdir(dirPath: string): Promise<void> {
    const resolved = resolvePath(dirPath);
    await fs.mkdir(resolved, { recursive: true });
  },

  /**
   * Gets information about a file or directory.
   */
  async stat(
    filePath: string
  ): Promise<{
    name: string;
    type: "file" | "directory";
    size: number;
    modified: string;
    created: string;
  }> {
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
   */
  async copyFile(source: string, destination: string): Promise<void> {
    const resolvedSource = resolvePath(source);
    const resolvedDest = resolvePath(destination);
    await fs.mkdir(path.dirname(resolvedDest), { recursive: true });
    await fs.copyFile(resolvedSource, resolvedDest);
  },

  /**
   * Moves/renames a file.
   */
  async moveFile(source: string, destination: string): Promise<void> {
    const resolvedSource = resolvePath(source);
    const resolvedDest = resolvePath(destination);
    await fs.mkdir(path.dirname(resolvedDest), { recursive: true });
    await fs.rename(resolvedSource, resolvedDest);
  },
};

export default filesystemService;

