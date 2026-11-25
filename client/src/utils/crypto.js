/**
 * Browser-side cryptographic helper functions.
 * Uses Web Crypto API for secure SHA-256 hashing.
 */

export async function hashPassword(password) {
  if (!password) return '';
  const encoder = new TextEncoder();
  const data = encoder.encode(password + '_smartq_salt_v1');
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

export function generateId(prefix = 'id') {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return `${prefix}_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).substring(2, 8)}`;
}

export function generateTokenNumber(servicePrefix = 'A', sequenceNumber = 1) {
  const p = (servicePrefix || 'A').toUpperCase().slice(0, 1);
  const num = String(sequenceNumber).padStart(3, '0');
  return `${p}${num}`;
}
