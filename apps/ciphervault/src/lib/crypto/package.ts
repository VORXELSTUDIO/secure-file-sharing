/**
 * CipherVault package format, version 1 ("CVLT").
 *
 *   magic "CVLT" (4) | version 0x01 (1) | headerLength u32 BE (4) | header JSON (UTF-8)
 *   then n+1 segments, each:  ciphertextLength u32 BE (4) | AES-256-GCM ciphertext+tag
 *
 * Segment 0 is the encrypted metadata JSON (file name, MIME type, expiry, ...).
 * Segments 1..n are the content, split into chunks of `cs` bytes.
 * IV of segment i  = 8-byte random nonce prefix (per package) || u32(i)    -> unique per key
 * AAD of segment i = header bytes || u32(i) || lastFlag                      -> header, order and
 *                                                                              truncation are authenticated
 * The header holds only non-secret data: version, kind, algorithm, KDF parameters/salt or
 * recipient envelopes, nonce prefix, chunk size/count, and optional user-chosen public label.
 * Each package uses a fresh key (fresh salt, or fresh random content key), so IVs never repeat.
 */
import { b64decode, b64encode, b64url, concat, readBlob, readU32, randomBytes, td, te, u32 } from './bytes';
import {
  aesDecrypt,
  aesEncrypt,
  AES_KEY_BYTES,
  deriveKeyFromPassword,
  importAesKey,
  importRsaPublic,
  keyId,
  SALT_BYTES,
  publicFingerprint,
} from './primitives';
import { recipientTag, unwrapForIdentity, wrapForIdentity } from './identity';

export const MAGIC = te.encode('CVLT');
export const FORMAT_VERSION = 1;
export const CHUNK_SIZE = 1024 * 1024;
export const ARMOR_PREFIX = 'CVLT1.';

export type PackageKind = 'text' | 'file' | 'capsule' | 'dual' | 'keybackup' | 'notes' | 'identity';

export type KdfInfo =
  | { t: 'pw'; i: number; s: string } // PBKDF2-SHA256, iterations, salt
  | { t: 'key'; kid: string } // random 256-bit key, public key id = SHA-256(key)[0..8]
  | { t: 'rsa'; r: { f: string; n?: string; w: string }[] } // RSA-OAEP envelopes per recipient fingerprint
  | { t: 'id'; s: string; r: { h: string; w: string }[] }; // identity envelopes: blinded HMAC tag + RSA-OAEP(label=id)

export type Header = {
  v: 1;
  k: PackageKind;
  a: 'A256GCM';
  kdf: KdfInfo;
  cs: number;
  n: number;
  np: string;
  ad?: string;
};

export type Meta = {
  name?: string;
  mime?: string;
  size: number;
  created: number;
  exp?: number;
  title?: string;
  [k: string]: unknown;
};

export type KeySpec =
  | { type: 'password'; password: string; iterations: number }
  | { type: 'key'; raw: Uint8Array<ArrayBuffer> }
  | { type: 'recipients'; recipients: { label?: string; spki: Uint8Array<ArrayBuffer> }[] }
  | { type: 'identities'; recipients: { id: string; spki: Uint8Array<ArrayBuffer> }[] };

export type Progress = (done: number, total: number) => void;

async function prepareKey(spec: KeySpec): Promise<{ key: CryptoKey; kdf: KdfInfo }> {
  if (spec.type === 'password') {
    const salt = randomBytes(SALT_BYTES);
    return {
      key: await deriveKeyFromPassword(spec.password, salt, spec.iterations),
      kdf: { t: 'pw', i: spec.iterations, s: b64url(salt) },
    };
  }
  if (spec.type === 'key') {
    return { key: await importAesKey(spec.raw), kdf: { t: 'key', kid: await keyId(spec.raw) } };
  }
  if (!spec.recipients.length) throw new Error('NO_RECIPIENTS');
  if (spec.type === 'identities') {
    const cek = randomBytes(AES_KEY_BYTES);
    const salt = randomBytes(16);
    const seen = new Set<string>();
    const r: { h: string; w: string }[] = [];
    for (const rc of spec.recipients) {
      if (seen.has(rc.id)) continue;
      seen.add(rc.id);
      r.push({ h: await recipientTag(salt, rc.id), w: b64url(await wrapForIdentity(cek, rc.id, rc.spki)) });
    }
    // Shuffle so envelope order does not reveal the order recipients were picked in.
    for (let i = r.length - 1; i > 0; i--) { const j = crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1); [r[i], r[j]] = [r[j], r[i]]; }
    const key = await importAesKey(cek);
    cek.fill(0);
    return { key, kdf: { t: 'id', s: b64url(salt), r } };
  }
  const cek = randomBytes(AES_KEY_BYTES);
  const envelopes = await Promise.all(
    spec.recipients.map(async r => {
      const pub = await importRsaPublic(r.spki);
      const wrapped = new Uint8Array(await crypto.subtle.encrypt({ name: 'RSA-OAEP' }, pub, cek));
      return { f: await publicFingerprint(r.spki), w: b64url(wrapped), ...(r.label ? { n: r.label.slice(0, 40) } : {}) };
    }),
  );
  const key = await importAesKey(cek);
  cek.fill(0);
  return { key, kdf: { t: 'rsa', r: envelopes } };
}

function ivFor(prefix: Uint8Array, i: number) {
  return concat(prefix, u32(i));
}

function aadFor(headerBytes: Uint8Array, i: number, last: boolean) {
  return concat(headerBytes, u32(i), new Uint8Array([last ? 1 : 0]));
}

export async function encryptPackage(opts: {
  kind: PackageKind;
  data: Blob;
  meta: Omit<Meta, 'size' | 'created'> & Partial<Meta>;
  key: KeySpec;
  publicLabel?: string;
  onProgress?: Progress;
  signal?: AbortSignal;
}): Promise<Blob> {
  const { key, kdf } = await prepareKey(opts.key);
  const n = Math.ceil(opts.data.size / CHUNK_SIZE);
  const np = randomBytes(8);
  const header: Header = { v: 1, k: opts.kind, a: 'A256GCM', kdf, cs: CHUNK_SIZE, n, np: b64url(np) };
  if (opts.publicLabel?.trim()) header.ad = opts.publicLabel.trim().slice(0, 200);
  const headerBytes = te.encode(JSON.stringify(header));
  const parts: BlobPart[] = [MAGIC, new Uint8Array([FORMAT_VERSION]), u32(headerBytes.length), headerBytes];

  const meta: Meta = { ...opts.meta, size: opts.data.size, created: Date.now() };
  const metaCt = await aesEncrypt(key, ivFor(np, 0), te.encode(JSON.stringify(meta)), aadFor(headerBytes, 0, n === 0));
  parts.push(u32(metaCt.length), metaCt);

  for (let i = 1; i <= n; i++) {
    if (opts.signal?.aborted) throw new Error('CANCELLED');
    const start = (i - 1) * CHUNK_SIZE;
    const chunk = await readBlob(opts.data, start, start + CHUNK_SIZE);
    const ct = await aesEncrypt(key, ivFor(np, i), chunk, aadFor(headerBytes, i, i === n));
    parts.push(u32(ct.length), ct);
    opts.onProgress?.(Math.min(start + CHUNK_SIZE, opts.data.size), opts.data.size);
  }
  if (n === 0) opts.onProgress?.(1, 1);
  return new Blob(parts, { type: 'application/octet-stream' });
}

export async function parseHeader(blob: Blob): Promise<{ header: Header; headerBytes: Uint8Array<ArrayBuffer>; offset: number }> {
  if (blob.size < 9) throw new Error('NOT_A_PACKAGE');
  const pre = await readBlob(blob, 0, 9);
  if (!MAGIC.every((b, i) => pre[i] === b)) throw new Error('NOT_A_PACKAGE');
  if (pre[4] !== FORMAT_VERSION) throw new Error('UNSUPPORTED_VERSION');
  const len = readU32(pre, 5);
  if (len > 1_000_000 || 9 + len > blob.size) throw new Error('CORRUPTED');
  const headerBytes = await readBlob(blob, 9, 9 + len);
  let header: Header;
  try {
    header = JSON.parse(td.decode(headerBytes));
  } catch {
    throw new Error('CORRUPTED');
  }
  if (header.v !== 1 || header.a !== 'A256GCM' || !header.kdf) throw new Error('UNSUPPORTED_VERSION');
  return { header, headerBytes, offset: 9 + len };
}

export type KeyResolver = (header: Header) => Promise<CryptoKey>;

export async function keyFromPassword(header: Header, password: string) {
  if (header.kdf.t !== 'pw') throw new Error('WRONG_KEY_TYPE');
  return deriveKeyFromPassword(password, b64decode(header.kdf.s), header.kdf.i);
}

export async function keyFromRaw(header: Header, raw: Uint8Array<ArrayBuffer>) {
  if (header.kdf.t !== 'key') throw new Error('WRONG_KEY_TYPE');
  if ((await keyId(raw)) !== header.kdf.kid) throw new Error('KEY_MISMATCH');
  return importAesKey(raw);
}

export async function keyFromPrivate(header: Header, privateKeys: { fp: string; key: CryptoKey }[]) {
  if (header.kdf.t !== 'rsa') throw new Error('WRONG_KEY_TYPE');
  for (const env of header.kdf.r) {
    const mine = privateKeys.find(p => p.fp === env.f);
    if (!mine) continue;
    const cek = new Uint8Array(await crypto.subtle.decrypt({ name: 'RSA-OAEP' }, mine.key, b64decode(env.w)));
    const key = await importAesKey(cek);
    cek.fill(0);
    return key;
  }
  throw new Error('NO_MATCHING_PRIVATE_KEY');
}

/** Finds this identity's envelope by its blinded tag, then unwraps with RSA-OAEP bound to the ID. */
export async function findIdentityEnvelope(header: Header, id: string) {
  if (header.kdf.t !== 'id') throw new Error('WRONG_KEY_TYPE');
  const tag = await recipientTag(b64decode(header.kdf.s), id);
  return header.kdf.r.find(e => e.h === tag) ?? null;
}

export async function keyFromIdentity(header: Header, id: string, privateKey: CryptoKey) {
  const env = await findIdentityEnvelope(header, id);
  if (!env) throw new Error('NOT_A_RECIPIENT');
  const cek = await unwrapForIdentity(b64decode(env.w), id, privateKey);
  const key = await importAesKey(cek);
  cek.fill(0);
  return key;
}

export class ExpiredError extends Error {
  constructor(public expiredAt: number) {
    super('EXPIRED');
  }
}

export async function decryptPackage(
  blob: Blob,
  key: CryptoKey,
  opts: { onProgress?: Progress; signal?: AbortSignal; ignoreExpiry?: boolean } = {},
): Promise<{ header: Header; meta: Meta; data: Blob }> {
  const { header, headerBytes, offset } = await parseHeader(blob);
  const np = b64decode(header.np);
  let pos = offset;
  const readSegment = async (i: number) => {
    if (pos + 4 > blob.size) throw new Error('CORRUPTED');
    const len = readU32(await readBlob(blob, pos, pos + 4));
    if (len > header.cs + 16 + 1_000_000 || pos + 4 + len > blob.size) throw new Error('CORRUPTED');
    const ct = await readBlob(blob, pos + 4, pos + 4 + len);
    pos += 4 + len;
    return aesDecrypt(key, ivFor(np, i), ct, aadFor(headerBytes, i, i === header.n));
  };
  const meta: Meta = JSON.parse(td.decode(await readSegment(0)));
  if (meta.exp && Date.now() > meta.exp && !opts.ignoreExpiry) throw new ExpiredError(meta.exp);
  const parts: BlobPart[] = [];
  let done = 0;
  for (let i = 1; i <= header.n; i++) {
    if (opts.signal?.aborted) throw new Error('CANCELLED');
    const pt = await readSegment(i);
    parts.push(pt);
    done += pt.length;
    opts.onProgress?.(done, meta.size || 1);
  }
  if (pos !== blob.size) throw new Error('CORRUPTED');
  if (header.n === 0) opts.onProgress?.(1, 1);
  return { header, meta, data: new Blob(parts, { type: meta.mime || 'application/octet-stream' }) };
}

// ---- Text armor for copy/paste, QR and URL fragments
export async function armor(blob: Blob) {
  return ARMOR_PREFIX + b64url(new Uint8Array(await blob.arrayBuffer()));
}

export function looksArmored(s: string) {
  return s.trim().startsWith(ARMOR_PREFIX);
}

export function dearmor(s: string): Blob {
  const t = s.trim();
  if (!t.startsWith(ARMOR_PREFIX)) throw new Error('NOT_A_PACKAGE');
  try {
    return new Blob([b64decode(t.slice(ARMOR_PREFIX.length))]);
  } catch {
    throw new Error('CORRUPTED');
  }
}

export function encodeBase64Std(b: Uint8Array) {
  return b64encode(b);
}
