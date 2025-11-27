/**
 * Echo Service - A simple test service for AI Code Tool.
 *
 * This service provides basic string manipulation functions
 * useful for testing and debugging.
 *
 * @example
 * const result = echo.reverse("Hello");
 * console.log(result); // "olleH"
 */
const echoService = {
  /**
   * Returns the input message unchanged.
   * @param message - The message to echo
   * @returns The same message
   *
   * @example
   * const result = echo.echo("Hello, World!");
   * console.log(result); // "Hello, World!"
   */
  echo(message: string): string {
    return message;
  },

  /**
   * Reverses a string.
   * @param text - The text to reverse
   * @returns The reversed text
   *
   * @example
   * const reversed = echo.reverse("Hello");
   * console.log(reversed); // "olleH"
   */
  reverse(text: string): string {
    return text.split("").reverse().join("");
  },

  /**
   * Repeats a string multiple times.
   * @param text - The text to repeat
   * @param times - Number of times to repeat (default: 2)
   * @returns The repeated text
   *
   * @example
   * const repeated = echo.repeat("Hi", 3);
   * console.log(repeated); // "HiHiHi"
   */
  repeat(text: string, times: number = 2): string {
    return text.repeat(times);
  },

  /**
   * Converts text to uppercase.
   * @param text - The text to convert
   * @returns Uppercase text
   *
   * @example
   * const upper = echo.toUpperCase("hello");
   * console.log(upper); // "HELLO"
   */
  toUpperCase(text: string): string {
    return text.toUpperCase();
  },

  /**
   * Converts text to lowercase.
   * @param text - The text to convert
   * @returns Lowercase text
   *
   * @example
   * const lower = echo.toLowerCase("HELLO");
   * console.log(lower); // "hello"
   */
  toLowerCase(text: string): string {
    return text.toLowerCase();
  },

  /**
   * Counts the number of characters in a string.
   * @param text - The text to count
   * @returns Number of characters
   *
   * @example
   * const len = echo.length("Hello");
   * console.log(len); // 5
   */
  length(text: string): number {
    return text.length;
  },

  /**
   * Waits for a specified number of milliseconds (for testing async).
   * @param ms - Milliseconds to wait
   * @returns A promise that resolves after the delay
   *
   * @example
   * await echo.delay(1000); // Wait 1 second
   */
  delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  },
};

export default echoService;
