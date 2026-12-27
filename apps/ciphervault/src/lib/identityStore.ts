import { idb } from './idb';
import { b64decode, b64encode } from './crypto/bytes';
import { importRsaPrivate } from './crypto/primitives';
import { createIdentityKeys, identityFingerprint, normalizeId, parseCard, type CardData } from './crypto/identity';
import { decryptPackage, encryptPackage, keyFromPassword, parseHeader } from './crypto/package';
import { currentIterations } from './password';

export type Identity = {
  id: 'self';
  uid: string; // 39-digit numeric ID
  name: string;
  spki: string; // base64
  fp: string;
  privateKey: CryptoKey; // stored as a CryptoKey object in IndexedDB only
  created: number;
};

export type IdContact = { id: string; name: string; spki: string; fp: string; verified: boolean; added: number; note?: string };

export const getIdentity = () => idb.get<Identity>('identity', 'self');

export async function createIdentity(name: string) {
  const k = await createIdentityKeys();
  const rec: Identity = { id: 'self', uid: k.id, name, spki: b64encode(k.spki), fp: k.fp, privateKey: k.privateKey, created: Date.now() };
  await idb.put('identity', rec);
  return rec;
}

export const renameIdentity = async (name: string) => {
  const me = await getIdentity();
  if (me) await idb.put('identity', { ...me, name });
};
export const deleteIdentity = () => idb.del('identity', 'self');

export const listIdContacts = () => idb.all<IdContact>('idcontacts').then(c => c.sort((a, b) => a.name.localeCompare(b.name)));

export async function addIdContact(card: CardData, opts: { expectedId?: string; name?: string; verified?: boolean } = {}) {
  if (opts.expectedId && normalizeId(opts.expectedId) !== card.id) throw new Error('ID_MISMATCH');
  const me = await getIdentity();
  if (me && me.uid === card.id) throw new Error('OWN_CARD');
  if (await idb.get('idcontacts', card.id)) throw new Error('DUPLICATE_CONTACT');
  const rec: IdContact = { id: card.id, name: opts.name?.trim() || card.name, spki: card.spki, fp: card.fp, verified: !!opts.verified, added: Date.now() };
  await idb.put('idcontacts', rec);
  return rec;
}
export const updateIdContact = (c: IdContact) => idb.put('idcontacts', c);
export const deleteIdContact = (id: string) => idb.del('idcontacts', id);

// ---- Encrypted identity backup (password, PBKDF2 + AES-256-GCM, kind "identity")
type IdentityBackup = {
  type: 'ciphervault-identity-backup';
  v: 1;
  uid: string;
  name: string;
  spki: string;
  pkcs8: string;
  created: number;
  contacts: IdContact[];
};

export async function buildIdentityBackup(password: string, includeContacts = true) {
  const me = await getIdentity();
  if (!me) throw new Error('NO_IDENTITY');
  const body: IdentityBackup = {
    type: 'ciphervault-identity-backup',
    v: 1,
    uid: me.uid,
    name: me.name,
    spki: me.spki,
    pkcs8: b64encode(new Uint8Array(await crypto.subtle.exportKey('pkcs8', me.privateKey))),
    created: me.created,
    contacts: includeContacts ? await listIdContacts() : [],
  };
  return encryptPackage({
    kind: 'identity',
    data: new Blob([JSON.stringify(body)]),
    meta: { mime: 'application/json', name: 'identity-backup.json' },
    key: { type: 'password', password, iterations: currentIterations() },
  });
}

/** Decrypts a backup and validates that ID, public and private key belong together. Does not save. */
export async function openIdentityBackup(blob: Blob, password: string) {
  const { header } = await parseHeader(blob);
  if (header.k !== 'identity') throw new Error('WRONG_KEY_TYPE');
  const { data } = await decryptPackage(blob, await keyFromPassword(header, password), { ignoreExpiry: true });
  const b = JSON.parse(await data.text()) as IdentityBackup;
  if (b.type !== 'ciphervault-identity-backup') throw new Error('CORRUPTED');
  const uid = normalizeId(b.uid);
  const spki = b64decode(b.spki);
  const privateKey = await importRsaPrivate(b64decode(b.pkcs8));
  // Prove the private key matches the public key before trusting the backup.
  const probe = crypto.getRandomValues(new Uint8Array(32));
  const pub = await crypto.subtle.importKey('spki', spki, { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['encrypt']);
  const back = new Uint8Array(await crypto.subtle.decrypt({ name: 'RSA-OAEP' }, privateKey, await crypto.subtle.encrypt({ name: 'RSA-OAEP' }, pub, probe)));
  if (!back.every((x, i) => x === probe[i])) throw new Error('CORRUPTED');
  const identity: Identity = { id: 'self', uid, name: b.name, spki: b.spki, fp: await identityFingerprint(uid, spki), privateKey, created: b.created };
  return { identity, contacts: b.contacts ?? [] };
}

export async function restoreIdentity(identity: Identity, contacts: IdContact[]) {
  await idb.put('identity', identity);
  let added = 0;
  for (const c of contacts) {
    if (c.id === identity.uid || (await idb.get('idcontacts', c.id))) continue;
    // Re-derive the fingerprint instead of trusting the stored one.
    try {
      const fp = await identityFingerprint(c.id, b64decode(c.spki));
      await idb.put('idcontacts', { ...c, fp });
      added++;
    } catch { /* skip malformed entry */ }
  }
  return added;
}

export { parseCard };
