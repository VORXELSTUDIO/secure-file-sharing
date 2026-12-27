// Encrypted notes vault. Notes are stored only as AES-GCM ciphertext in IndexedDB.
import { idb, uid } from './idb';
import { b64decode, b64encode, randomBytes, td, te } from './crypto/bytes';
import { aesDecrypt, aesEncrypt, deriveKeyFromPassword, IV_BYTES, SALT_BYTES } from './crypto/primitives';
import { getSettings } from './settings';

export type NoteData = { title: string; body: string; category: string; tags: string[] };
export type Note = NoteData & { id: string; updated: number };
type VaultMeta = { id: 'notesVault'; salt: string; iter: number; check: { iv: string; ct: string } };
type StoredNote = { id: string; iv: string; ct: string; updated: number };

const CHECK = te.encode('ciphervault-notes-check-v1');

export const getVaultMeta = () => idb.get<VaultMeta>('meta', 'notesVault');

export async function createVault(password: string) {
  const salt = randomBytes(SALT_BYTES);
  const iter = getSettings().iterations;
  const key = await deriveKeyFromPassword(password, salt, iter);
  const iv = randomBytes(IV_BYTES);
  const ct = await aesEncrypt(key, iv, CHECK, te.encode('check'));
  await idb.put('meta', { id: 'notesVault', salt: b64encode(salt), iter, check: { iv: b64encode(iv), ct: b64encode(ct) } } satisfies VaultMeta);
  return key;
}

export async function unlockVault(password: string) {
  const meta = await getVaultMeta();
  if (!meta) throw new Error('CORRUPTED');
  const key = await deriveKeyFromPassword(password, b64decode(meta.salt), meta.iter);
  await aesDecrypt(key, b64decode(meta.check.iv), b64decode(meta.check.ct), te.encode('check'));
  return key;
}

export async function saveNote(key: CryptoKey, data: NoteData, id: string = uid()): Promise<Note> {
  const iv = randomBytes(IV_BYTES); // fresh IV for every save
  const ct = await aesEncrypt(key, iv, te.encode(JSON.stringify(data)), te.encode(id));
  const updated = Date.now();
  await idb.put('notes', { id, iv: b64encode(iv), ct: b64encode(ct), updated } satisfies StoredNote);
  return { ...data, id, updated };
}

export async function loadNotes(key: CryptoKey): Promise<Note[]> {
  const rows = await idb.all<StoredNote>('notes');
  const out = await Promise.all(
    rows.map(async r => {
      const pt = await aesDecrypt(key, b64decode(r.iv), b64decode(r.ct), te.encode(r.id));
      return { ...(JSON.parse(td.decode(pt)) as NoteData), id: r.id, updated: r.updated };
    }),
  );
  return out.sort((a, b) => b.updated - a.updated);
}

export const deleteNote = (id: string) => idb.del('notes', id);

export async function resetVault() {
  await idb.clear('notes');
  await idb.del('meta', 'notesVault');
}
