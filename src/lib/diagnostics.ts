/**
 * A tiny in-memory ring buffer for failures that the app currently swallows.
 *
 * Every `catch {}` in Vela is deliberate — a failed haptic or a missing splash
 * option should never break the app — but it also means nothing is ever
 * reported. Entries are kept locally only; Vela has no servers and this file
 * never touches the network.
 */

export type DiagnosticLevel = 'warn' | 'error';

export type DiagnosticEntry = {
  id: number;
  at: number;
  level: DiagnosticLevel;
  scope: string;
  message: string;
};

const MAX_ENTRIES = 60;

let entries: DiagnosticEntry[] = [];
let nextId = 1;
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) {
    try {
      listener();
    } catch {
      // A broken listener must not break the app.
    }
  }
}

function describe(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === 'string') return error;
  try {
    return JSON.stringify(error) ?? String(error);
  } catch {
    return String(error);
  }
}

function push(level: DiagnosticLevel, scope: string, error: unknown) {
  entries = [
    ...entries,
    {
      id: nextId++,
      at: Date.now(),
      level,
      scope,
      message: describe(error).slice(0, 240),
    },
  ].slice(-MAX_ENTRIES);
  emit();
}

export function logWarning(scope: string, error: unknown): void {
  push('warn', scope, error);
}

export function logError(scope: string, error: unknown): void {
  push('error', scope, error);
}

export function getEntries(): DiagnosticEntry[] {
  return entries;
}

export function clearEntries(): void {
  if (!entries.length) return;
  entries = [];
  emit();
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Human-readable dump for the share sheet. */
export function formatEntries(): string {
  if (!entries.length) return 'No problems recorded in this session.';
  const lines = entries.map((entry) => {
    const time = new Date(entry.at).toISOString().slice(11, 19);
    return `${time}  ${entry.level.toUpperCase().padEnd(5)}  ${entry.scope}: ${entry.message}`;
  });
  return [`Vela diagnostics — ${entries.length} entr(ies)`, '', ...lines].join(
    '\n',
  );
}