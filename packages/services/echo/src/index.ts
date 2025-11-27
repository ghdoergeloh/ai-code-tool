/**
 * Echo Service Implementation
 */

const echoService = {
  /**
   * Returns the input message unchanged.
   */
  echo(message: string): string {
    return message;
  },

  /**
   * Reverses a string.
   */
  reverse(text: string): string {
    return text.split("").reverse().join("");
  },

  /**
   * Repeats a string multiple times.
   */
  repeat(text: string, times: number = 2): string {
    return text.repeat(times);
  },

  /**
   * Converts text to uppercase.
   */
  toUpperCase(text: string): string {
    return text.toUpperCase();
  },

  /**
   * Converts text to lowercase.
   */
  toLowerCase(text: string): string {
    return text.toLowerCase();
  },

  /**
   * Counts the number of characters in a string.
   */
  length(text: string): number {
    return text.length;
  },

  /**
   * Waits for a specified number of milliseconds.
   */
  delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  },
};

export default echoService;

