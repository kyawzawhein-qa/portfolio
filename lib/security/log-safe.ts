/** Strip CR/LF from values before logging to reduce log injection risk. */
export function sanitizeLogValue(value: string): string {
  return value.replace(/[\r\n]/g, " ");
}