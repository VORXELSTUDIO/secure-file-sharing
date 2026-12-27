import { b64encode } from './crypto/bytes';
import { encryptPackage } from './crypto/package';
import { currentIterations } from './password';
import { addContact, importPair, listContacts, listKeys, saveSymKey, type Contact, type KeyRecord, type PairKey, type SymKey } from './store';

type BackupFile = {
  type: 'ciphervault-key-backup';
  v: 1;
  syms: { label: string; tags: string[]; key: string }[];
  pairs: { label: string; tags: string[]; spki: string; pkcs8: string; created: number }[];
  contacts: { label: string; spki: string; fp: string }[];
};

/** Exports keys (private keys included) into a password-encrypted .cvlt package. */
export async function buildKeyBackup(keys: KeyRecord[], contacts: Contact[], password: string) {
  const pairs = await Promise.all(
    keys.filter((k): k is PairKey => k.type === 'pair').map(async k => ({
      label: k.label, tags: k.tags, spki: k.spki, created: k.created,
      pkcs8: b64encode(new Uint8Array(await crypto.subtle.exportKey('pkcs8', k.privateKey))),
    })),
  );
  const body: BackupFile = {
    type: 'ciphervault-key-backup',
    v: 1,
    syms: keys.filter((k): k is SymKey => k.type === 'sym').map(k => ({ label: k.label, tags: k.tags, key: k.key })),
    pairs,
    contacts: contacts.map(c => ({ label: c.label, spki: c.spki, fp: c.fp })),
  };
  return encryptPackage({
    kind: 'keybackup',
    data: new Blob([JSON.stringify(body)]),
    meta: { mime: 'application/json' },
    key: { type: 'password', password, iterations: currentIterations() },
  });
}

export async function restoreKeyBackup(data: Blob) {
  const body = JSON.parse(await data.text()) as BackupFile;
  if (body.type !== 'ciphervault-key-backup') throw new Error('CORRUPTED');
  const [keys, contacts] = await Promise.all([listKeys(), listContacts()]);
  const haveSym = new Set(keys.flatMap(k => (k.type === 'sym' ? [k.key] : [])));
  const haveSpki = new Set(keys.flatMap(k => (k.type === 'pair' ? [k.spki] : [])));
  const haveFp = new Set(contacts.map(c => c.fp));
  let added = 0;
  for (const s of body.syms ?? []) if (!haveSym.has(s.key)) { await saveSymKey(s.label, s.key, s.tags ?? []); added++; }
  for (const p of body.pairs ?? []) if (!haveSpki.has(p.spki)) { await importPair(p.label, p.spki, p.pkcs8, p.tags ?? [], p.created); added++; }
  for (const c of body.contacts ?? []) if (!haveFp.has(c.fp)) { await addContact(c.label, c.spki, c.fp); added++; }
  return added;
}
