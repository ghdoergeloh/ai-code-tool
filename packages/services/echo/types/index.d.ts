/**
 * Echo Service - A simple test service for AI Code Tool.
 *
 * This service provides basic string manipulation functions
 * useful for testing and debugging.
 *
 * @example
 * // Echo a message
 * const result = echo.echo("Hello, World!");
 * console.log(result); // "Hello, World!"
 *
 * @example
 * // Reverse a string
 * const reversed = echo.reverse("Hello");
 * console.log(reversed); // "olleH"
 *
 * @example
 * // Repeat a string
 * const repeated = echo.repeat("Hi", 3);
 * console.log(repeated); // "HiHiHi"
 */
declare const echo: {
  /**
   * Returns the input message unchanged.
   * @param message - The message to echo
   * @returns The same message
   */
  echo(message: string): string;

  /**
   * Reverses a string.
   * @param text - The text to reverse
   * @returns The reversed text
   */
  reverse(text: string): string;

  /**
   * Repeats a string multiple times.
   * @param text - The text to repeat
   * @param times - Number of times to repeat (default: 2)
   * @returns The repeated text
   */
  repeat(text: string, times?: number): string;

  /**
   * Converts text to uppercase.
   * @param text - The text to convert
   * @returns Uppercase text
   */
  toUpperCase(text: string): string;

  /**
   * Converts text to lowercase.
   * @param text - The text to convert
   * @returns Lowercase text
   */
  toLowerCase(text: string): string;

  /**
   * Counts the number of characters in a string.
   * @param text - The text to count
   * @returns Number of characters
   */
  length(text: string): number;

  /**
   * Waits for a specified number of milliseconds (for testing async).
   * @param ms - Milliseconds to wait
   * @returns A promise that resolves after the delay
   */
  delay(ms: number): Promise<void>;
};

export = echo;

