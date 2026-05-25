const BASE62 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';

/**
 * Generate an 8-character base62 identifier.
 * 62^8 ≈ 218 trillion possibilities — collision-safe for any practical document size.
 */
export function generateUid(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  let result = '';
  for (let i = 0; i < 8; i++) {
    result += BASE62[bytes[i] % 62];
  }
  return result;
}
