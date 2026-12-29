/** Returns a normalized address, or null when the request isn't worth a lookup. */
export function parseAccountEmail(value: unknown) {
  const email = (value as { email?: unknown } | null)?.email;
  if (typeof email !== 'string' || email.length > 254) return null;
  const address = email.trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address) ? address : null;
}
