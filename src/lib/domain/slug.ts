/** Unicode-safe slug: keeps letters/numbers from any script (Arabic included), hyphenates the rest. */
export function slugify(input: string): string {
  const s = input
    .normalize('NFKC')
    .trim()
    .toLowerCase()
    .replace(/[ً-ٰٟ]/g, '') // Arabic diacritics
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '');
  return s || 'untitled';
}

/** ASCII-only name for storage object keys (Supabase rejects some non-ASCII keys). */
export function asciiName(input: string): string {
  const s = input
    .normalize('NFKD')
    .replace(/[^\x00-\x7F]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return s || 'file';
}

export function shortId(length = 6): string {
  return Math.random().toString(36).slice(2, 2 + length);
}
