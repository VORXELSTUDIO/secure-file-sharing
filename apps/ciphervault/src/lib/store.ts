import { idb, uid } from './idb';
import { b64decode, b64encode } from './crypto/bytes';
import { generateRsaPair, importRsaPrivate, keyId, parseKeyString, publicFingerprint, KEY_PREFIX } from './crypto/primitives';
import { b64url } from './crypto/bytes';
import { getSettings } from './settings';

// ---------- Keys ----------
export type SymKey = { id: string; type: 'sym'; label: string; tags: string[]; key: string; kid: string; created: number };
export type PairKey = {
  id: string;
  type: 'pair';
  label: string;
  tags: string[];
  spki: string; // base64
  fp: string;
  privateKey: CryptoKey; // stored as a CryptoKey object in IndexedDB, never in localStorage
  created: number;
};
export type KeyRecord = SymKey | PairKey;
export type Contact = { id: string; label: string; spki: string; fp: string; added: number };

export const listKeys = () => idb.all<KeyRecord>('keys').then(k => k.sort((a, b) => b.created - a.created));
export const listContacts = () => idb.all<Contact>('contacts').then(c => c.sort((a, b) => a.label.localeCompare(b.label)));

export async function saveSymKey(label: string, key: string, tags: string[] = []) {
  const raw = parseKeyString(key);
  const rec: SymKey = { id: uid(), type: 'sym', label, tags, key, kid: await keyId(raw), created: Date.now() };
  await idb.put('keys', rec);
  return rec;
}

export async function createPair(label: string, tags: string[] = []) {
  const pair = await generateRsaPair();
  const spki = new Uint8Array(await crypto.subtle.exportKey('spki', pair.publicKey));
  const rec: PairKey = {
    id: uid(),
    type: 'pair',
    label,
    tags,
    spki: b64encode(spki),
    fp: await publicFingerprint(spki),
    privateKey: pair.privateKey,
    created: Date.now(),
  };
  await idb.put('keys', rec);
  return rec;
}

export async function importPair(label: string, spkiB64: string, pkcs8B64: string, tags: string[] = [], created = Date.now()) {
  const spki = b64decode(spkiB64);
  const rec: PairKey = {
    id: uid(),
    type: 'pair',
    label,
    tags,
    spki: spkiB64,
    fp: await publicFingerprint(spki),
    privateKey: await importRsaPrivate(b64decode(pkcs8B64)),
    created,
  };
  await idb.put('keys', rec);
  return rec;
}

export const updateKey = (rec: KeyRecord) => idb.put('keys', rec);
export const deleteKey = (id: string) => idb.del('keys', id);

// Public key share string: CVPUB1.<base64url(JSON)>
export const PUB_PREFIX = 'CVPUB1.';
export function exportPublicKey(label: string, spki: string) {
  return PUB_PREFIX + b64url(new TextEncoder().encode(JSON.stringify({ t: 'ciphervault-public-key', n: label, k: spki })));
}
export async function parsePublicKey(s: string) {
  const t = s.trim();
  if (!t.startsWith(PUB_PREFIX)) throw new Error('BAD_PUBLIC_KEY');
  try {
    const obj = JSON.parse(new TextDecoder().decode(b64decode(t.slice(PUB_PREFIX.length))));
    const spki = b64decode(obj.k);
    await crypto.subtle.importKey('spki', spki, { name: 'RSA-OAEP', hash: 'SHA-256' }, true, ['encrypt']);
    return { label: String(obj.n || 'Recipient'), spki: obj.k as string, fp: await publicFingerprint(spki) };
  } catch {
    throw new Error('BAD_PUBLIC_KEY');
  }
}

export async function addContact(label: string, spki: string, fp: string) {
  const existing = (await listContacts()).find(c => c.fp === fp);
  if (existing) throw new Error('DUPLICATE_KEY');
  const rec: Contact = { id: uid(), label, spki, fp, added: Date.now() };
  await idb.put('contacts', rec);
  return rec;
}
export const updateContact = (c: Contact) => idb.put('contacts', c);
export const deleteContact = (id: string) => idb.del('contacts', id);

export { KEY_PREFIX };

// ---------- History ----------
export type HistoryEntry = {
  id: string;
  ts: number;
  op: 'encrypt' | 'decrypt' | 'hash' | 'keygen' | 'export' | 'import';
  feature: string;
  name?: string;
  size?: number;
  status: 'success' | 'failed' | 'cancelled';
};

export async function logHistory(e: Omit<HistoryEntry, 'id' | 'ts'>) {
  if (!getSettings().historyEnabled) return;
  await idb.put('history', { ...e, id: uid(), ts: Date.now() });
}
export const listHistory = () => idb.all<HistoryEntry>('history').then(h => h.sort((a, b) => b.ts - a.ts));
export const clearHistory = () => idb.clear('history');
