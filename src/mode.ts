export type Mode = 'stage' | 'capture' | 'dev';

const VALID: ReadonlyArray<Mode> = ['stage', 'capture', 'dev'];

export function parseMode(search: string): Mode {
  const params = new URLSearchParams(search);
  const raw = params.get('mode');
  if (raw && (VALID as readonly string[]).includes(raw)) return raw as Mode;
  return 'stage';
}
