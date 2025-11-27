/**
 * Filesystem Service - File and directory operations for AI Code Tool.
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
 * // Write a file
 * await filesystem.writeFile("output.txt", "Hello, World!");
 *
 * @example
 * // List directory contents
 * const files = await filesystem.listDir("src");
 * for (const file of files) {
 *   console.log(`${file.name} (${file.type})`);
 * }
 */
declare const filesystem: {
  /**
   * Reads the content of a file.
   * @param filePath - Path to the file (relative to base directory)
   * @returns The file content as a string
   * @throws Error if file does not exist or cannot be read
   */
  readFile(filePath: string): Promise<string>;

  /**
   * Writes content to a file. Creates the file if it doesn't exist.
   * @param filePath - Path to the file (relative to base directory)
   * @param content - Content to write
   * @throws Error if file cannot be written
   */
  writeFile(filePath: string, content: string): Promise<void>;

  /**
   * Appends content to a file. Creates the file if it doesn't exist.
   * @param filePath - Path to the file (relative to base directory)
   * @param content - Content to append
   */
  appendFile(filePath: string, content: string): Promise<void>;

  /**
   * Checks if a file or directory exists.
   * @param filePath - Path to check
   * @returns true if the path exists
   */
  exists(filePath: string): Promise<boolean>;

  /**
   * Deletes a file.
   * @param filePath - Path to the file to delete
   * @throws Error if file does not exist or cannot be deleted
   */
  deleteFile(filePath: string): Promise<void>;

  /**
   * Entry in a directory listing.
   */
  interface DirEntry {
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
   * Lists contents of a directory.
   * @param dirPath - Path to the directory (relative to base directory)
   * @returns Array of directory entries
   * @throws Error if directory does not exist
   */
  listDir(dirPath: string): Promise<DirEntry[]>;

  /**
   * Creates a directory. Creates parent directories if needed.
   * @param dirPath - Path to the directory to create
   */
  mkdir(dirPath: string): Promise<void>;

  /**
   * Gets information about a file or directory.
   * @param filePath - Path to the file or directory
   * @returns File/directory information
   */
  stat(filePath: string): Promise<{
    name: string;
    type: "file" | "directory";
    size: number;
    modified: string;
    created: string;
  }>;

  /**
   * Copies a file.
   * @param source - Source file path
   * @param destination - Destination file path
   */
  copyFile(source: string, destination: string): Promise<void>;

  /**
   * Moves/renames a file.
   * @param source - Source file path
   * @param destination - Destination file path
   */
  moveFile(source: string, destination: string): Promise<void>;
};

export = filesystem;

