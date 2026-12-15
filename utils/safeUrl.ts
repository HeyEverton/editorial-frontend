/**
 * Valida se uma URL externa usa exclusivamente protocolo http: ou https:,
 * bloqueando esquemas perigosos como javascript:, data:, vbscript:, file:, etc.
 */
export function toSafeHttpUrl(raw?: string | null): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}
