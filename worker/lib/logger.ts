export function logInfo(message: string, data: Record<string, unknown> = {}): void {
  console.log(JSON.stringify({ level: 'info', message, ...data, ts: new Date().toISOString() }));
}

export function logError(message: string, error: unknown, data: Record<string, unknown> = {}): void {
  console.error(
    JSON.stringify({
      level: 'error',
      message,
      error: error instanceof Error ? error.message : String(error),
      ...data,
      ts: new Date().toISOString(),
    })
  );
}
