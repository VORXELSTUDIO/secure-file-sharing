// Thin, auditable wrappers around the Web Crypto API. No custom algorithms.
import { sha256 as nobleSha256 } from '@noble/hashes/sha2.js';
import { b64decode, b64url, hex, randomBytes, te } from './bytes';

export const AES_KEY_BYTES = 32; // AES-256
export const IV_BYTES = 12; // 96-bit GCM nonce
export const SALT_BYTES = 16;
export const DEFAULT_ITERATIONS = 600_000; // OWASP 2023 guidance for PBKDF2-HMAC-SHA256
export const MIN_ITERATIONS = 100_000;

export async function deriveKeyFromPassword(password: string, salt: Uint8Array<ArrayBuffer>, iterations: number) {
  if (!password) throw new Error('EMPTY_PASSWORD');
  const base = await crypto.subtle.importKey('raw', te.encode(password.normalize('NFC')), 'PBKDF2', false, [
    'deriveKey',
  ]);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

export function importAesKey(raw: Uint8Array<ArrayBuffer>, extractable = false) {
  if (raw.length !== AES_KEY_BYTES) throw new Error('BAD_KEY');
  return crypto.subtle.importKey('raw', raw, { name: 'AES-GCM' }, extractable, ['encrypt', 'decrypt']);
}

export async function aesEncrypt(key: CryptoKey, iv: Uint8Array<ArrayBuffer>, data: Uint8Array<ArrayBuffer>, aad?: Uint8Array<ArrayBuffer>) {
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: aad, tagLength: 128 }, key, data);
  return new Uint8Array(ct);
}

export async function aesDecrypt(key: CryptoKey, iv: Uint8Array<ArrayBuffer>, data: Uint8Array<ArrayBuffer>, aad?: Uint8Array<ArrayBuffer>) {
  try {
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv, additionalData: aad, tagLength: 128 }, key, data);
    return new Uint8Array(pt);
  } catch {
    // The authentication tag did not verify: wrong key/password or modified data.
    throw new Error('AUTH_FAILED');
  }
}

export async function sha256(data: Uint8Array<ArrayBuffer>) {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', data));
}

/** Incremental SHA-256 over a Blob, reading 4 MiB at a time so large files never load fully into memory. */
export async function sha256Blob(blob: Blob, onProgress?: (done: number, total: number) => void, signal?: AbortSignal) {
  const h = nobleSha256.create();
  const step = 4 * 1024 * 1024;
  for (let o = 0; o < blob.size; o += step) {
    if (signal?.aborted) throw new Error('CANCELLED');
    h.update(new Uint8Array(await blob.slice(o, o + step).arrayBuffer()));
    onProgress?.(Math.min(o + step, blob.size), blob.size);
  }
  onProgress?.(blob.size, blob.size);
  return hex(h.digest());
}

// ---- Symmetric key strings: "cvk1_" + base64url(32 random bytes)
export const KEY_PREFIX = 'cvk1_';

export function generateKeyString() {
  return KEY_PREFIX + b64url(randomBytes(AES_KEY_BYTES));
}

export function parseKeyString(s: string): Uint8Array<ArrayBuffer> {
  const t = s.trim();
  if (!t.startsWith(KEY_PREFIX)) throw new Error('BAD_KEY');
  const raw = b64decode(t.slice(KEY_PREFIX.length));
  if (raw.length !== AES_KEY_BYTES) throw new Error('BAD_KEY');
  return raw;
}

/** Short public identifier of a symmetric key (hash, not the key itself). */
export async function keyId(raw: Uint8Array<ArrayBuffer>) {
  return hex(await sha256(raw)).slice(0, 16);
}

// ---- RSA-OAEP (3072-bit, SHA-256) for multi-recipient envelopes
export const RSA_PARAMS: RsaHashedKeyGenParams = {
  name: 'RSA-OAEP',
  modulusLength: 3072,
  publicExponent: new Uint8Array([1, 0, 1]),
  hash: 'SHA-256',
};

export function generateRsaPair() {
  return crypto.subtle.generateKey(RSA_PARAMS, true, ['encrypt', 'decrypt']) as Promise<CryptoKeyPair>;
}

export function importRsaPublic(spki: Uint8Array<ArrayBuffer>) {
  return crypto.subtle.importKey('spki', spki, { name: 'RSA-OAEP', hash: 'SHA-256' }, true, ['encrypt']);
}

export function importRsaPrivate(pkcs8: Uint8Array<ArrayBuffer>) {
  return crypto.subtle.importKey('pkcs8', pkcs8, { name: 'RSA-OAEP', hash: 'SHA-256' }, true, ['decrypt']);
}

export async function publicFingerprint(spki: Uint8Array<ArrayBuffer>) {
  return hex(await sha256(spki)).slice(0, 32);
}

export function formatFingerprint(fp: string) {
  return fp.toUpperCase().match(/.{1,4}/g)?.join(' ') ?? fp;
}

export function safeErrorCode(e: unknown): string {
  const m = e instanceof Error ? e.message : '';
  return /^[A-Z_]+$/.test(m) ? m : 'UNKNOWN';
}
