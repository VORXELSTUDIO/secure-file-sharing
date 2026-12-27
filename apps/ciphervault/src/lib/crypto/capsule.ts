/**
 * Secure Capsule plaintext bundle (encrypted as a whole with the package format):
 *   manifestLength u32 BE | manifest JSON | file bytes concatenated in manifest order
 */
import { readBlob, readU32, td, te, u32 } from './bytes';

export type CapsuleMessage = { id: string; title: string; body: string };
export type CapsuleFileEntry = { name: string; mime: string; size: number; lastModified: number };
export type CapsuleManifest = {
  type: 'ciphervault-capsule';
  v: 1;
  title: string;
  description: string;
  messages: CapsuleMessage[];
  files: CapsuleFileEntry[];
};

export function buildCapsule(title: string, description: string, messages: CapsuleMessage[], files: File[]): Blob {
  const manifest: CapsuleManifest = {
    type: 'ciphervault-capsule',
    v: 1,
    title,
    description,
    messages,
    files: files.map(f => ({ name: f.name, mime: f.type || 'application/octet-stream', size: f.size, lastModified: f.lastModified })),
  };
  const mBytes = te.encode(JSON.stringify(manifest));
  return new Blob([u32(mBytes.length), mBytes, ...files]);
}

export async function openCapsule(blob: Blob): Promise<{ manifest: CapsuleManifest; files: { entry: CapsuleFileEntry; blob: Blob }[] }> {
  const len = readU32(await readBlob(blob, 0, 4));
  if (len + 4 > blob.size) throw new Error('CORRUPTED');
  const manifest = JSON.parse(td.decode(await readBlob(blob, 4, 4 + len))) as CapsuleManifest;
  if (manifest.type !== 'ciphervault-capsule') throw new Error('CORRUPTED');
  let o = 4 + len;
  const files = manifest.files.map(entry => {
    const b = blob.slice(o, o + entry.size, entry.mime);
    o += entry.size;
    return { entry, blob: b };
  });
  if (o !== blob.size) throw new Error('CORRUPTED');
  return { manifest, files };
}
