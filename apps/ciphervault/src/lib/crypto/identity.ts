/**
 * Identity-based (contact) encryption.
 *
 * - An identity = random 128-bit numeric ID (display only, never used as key material)
 *   + an RSA-OAEP-3072/SHA-256 key pair generated with Web Crypto.
 * - Identity fingerprint = SHA-256("CVID1|" + id + "|" + spki), first 128 bits, hex. It binds the ID
 *   to the public key, so a card whose ID or key was swapped shows a different fingerprint.
 * - Packages (kdf.t = "id"): a fresh random AES-256 content key encrypts the data (package.ts).
 *   For each recipient the content key is wrapped with RSA-OAEP using label "CVID1:<id>", so the
 *   envelope only opens for the holder of that private key acting as that ID.
 *   Each envelope is tagged with HMAC-SHA256(salt, "cv-rcpt|" + id)[0..8], salt random per package.
 *   The tag lets a recipient find their envelope without the header listing IDs in plaintext;
 *   tags are unlinkable across packages. The full recipient list lives in the encrypted metadata.
 */
import { b64decode, b64url, hex, randomBytes, te } from './bytes';
import { generateRsaPair, importRsaPublic, sha256 } from './primitives';

export const ID_PREFIX = 'CVID1.';
const MAX_ID = (1n << 128n) - 1n;

export function generateNumericId(): string {
  const b = randomBytes(16);
  let n = 0n;
  for (const x of b) n = (n << 8n) | BigInt(x);
  return n.toString(10).padStart(39, '0');
}

export function normalizeId(s: string): string {
  const d = s.replace(/[\s-]/g, '');
  if (!/^\d{1,39}$/.test(d) || BigInt(d) > MAX_ID) throw new Error('BAD_IDENTITY_ID');
  return d.padStart(39, '0');
}

export function formatId(id: string) {
  return id.match(/.{1,3}/g)?.join(' ') ?? id;
}

export async function identityFingerprint(id: string, spki: Uint8Array<ArrayBuffer>) {
  const data = new Uint8Array([...te.encode(`CVID1|${id}|`), ...spki]);
  return hex(await sha256(data)).slice(0, 32);
}

export async function createIdentityKeys() {
  const pair = await generateRsaPair();
  const spki = new Uint8Array(await crypto.subtle.exportKey('spki', pair.publicKey));
  const id = generateNumericId();
  return { id, spki, privateKey: pair.privateKey, fp: await identityFingerprint(id, spki) };
}

// ---- Public identity cards: CVID1.<base64url(JSON)>
export type CardData = { id: string; name: string; spki: string; fp: string };

export function exportCard(id: string, name: string, spkiB64: string) {
  return ID_PREFIX + b64url(te.encode(JSON.stringify({ t: 'ciphervault-identity', v: 1, id, n: name, k: spkiB64 })));
}

export async function parseCard(s: string): Promise<CardData> {
  const t = s.trim();
  if (!t.startsWith(ID_PREFIX)) throw new Error('BAD_IDENTITY_CARD');
  let obj: { t?: string; id?: string; n?: string; k?: string };
  try {
    obj = JSON.parse(new TextDecoder().decode(b64decode(t.slice(ID_PREFIX.length))));
  } catch {
    throw new Error('BAD_IDENTITY_CARD');
  }
  if (obj.t !== 'ciphervault-identity' || !obj.id || !obj.k) throw new Error('BAD_IDENTITY_CARD');
  const id = normalizeId(obj.id);
  const spki = b64decode(obj.k);
  try {
    const key = await importRsaPublic(spki);
    if ((key.algorithm as RsaHashedKeyAlgorithm).modulusLength < 2048) throw new Error();
  } catch {
    throw new Error('BAD_IDENTITY_CARD');
  }
  return { id, name: String(obj.n || 'Contact').slice(0, 60), spki: obj.k, fp: await identityFingerprint(id, spki) };
}

// ---- Envelopes
export const oaepLabel = (id: string) => te.encode(`CVID1:${id}`);

export async function recipientTag(salt: Uint8Array<ArrayBuffer>, id: string) {
  const k = await crypto.subtle.importKey('raw', salt, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = new Uint8Array(await crypto.subtle.sign('HMAC', k, te.encode(`cv-rcpt|${id}`)));
  return b64url(mac.slice(0, 8));
}

export async function wrapForIdentity(cek: Uint8Array<ArrayBuffer>, id: string, spki: Uint8Array<ArrayBuffer>) {
  const pub = await importRsaPublic(spki);
  return new Uint8Array(await crypto.subtle.encrypt({ name: 'RSA-OAEP', label: oaepLabel(id) }, pub, cek));
}

export async function unwrapForIdentity(wrapped: Uint8Array<ArrayBuffer>, id: string, privateKey: CryptoKey) {
  try {
    return new Uint8Array(await crypto.subtle.decrypt({ name: 'RSA-OAEP', label: oaepLabel(id) }, privateKey, wrapped));
  } catch {
    throw new Error('IDENTITY_KEY_MISMATCH');
  }
}
