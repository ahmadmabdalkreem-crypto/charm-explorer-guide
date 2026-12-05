export function safeActionError(_cause: unknown, publicMessage: string): Error {
  return new Error(publicMessage);
}
