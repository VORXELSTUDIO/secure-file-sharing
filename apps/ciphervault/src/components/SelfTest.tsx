import { CheckCircle2, FlaskConical, Loader2, XCircle } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@project/components/ui/button';
import { createIdentityKeys } from '../lib/crypto/identity';
import { armor, dearmor, decryptPackage, encryptPackage, keyFromIdentity, keyFromPassword, keyFromPrivate, keyFromRaw, parseHeader } from '../lib/crypto/package';
import { buildCapsule, openCapsule } from '../lib/crypto/capsule';
import { generateKeyString, generateRsaPair, parseKeyString, publicFingerprint, sha256Blob } from '../lib/crypto/primitives';
import { useT } from '../lib/i18n';
import { Panel } from './kit';

type Result = { name: string; ok: boolean };

/** Runs real encrypt/decrypt round-trips in this browser to verify the engine works here. Uses throwaway data only. */
async function runTests(): Promise<Result[]> {
  const out: Result[] = [];
  const check = async (name: string, fn: () => Promise<boolean>) => {
    try { out.push({ name, ok: await fn() }); } catch { out.push({ name, ok: false }); }
  };
  const data = crypto.getRandomValues(new Uint8Array(1_500_000 % 65536)).slice();
  const big = new Blob([new Uint8Array(2_200_000).map((_, i) => i % 251)]);
  await check('AES-256-GCM + PBKDF2 round-trip (2.1 MB, 3 chunks)', async () => {
    const p = await encryptPackage({ kind: 'file', data: big, meta: {}, key: { type: 'password', password: 'self-test', iterations: 100_000 } });
    const r = await decryptPackage(p, await keyFromPassword((await parseHeader(p)).header, 'self-test'));
    return (await sha256Blob(r.data)) === (await sha256Blob(big));
  });
  await check('Wrong password is rejected', async () => {
    const p = await encryptPackage({ kind: 'text', data: new Blob([data]), meta: {}, key: { type: 'password', password: 'a', iterations: 100_000 } });
    try { await decryptPackage(p, await keyFromPassword((await parseHeader(p)).header, 'b')); return false; } catch { return true; }
  });
  await check('Tampered ciphertext is detected', async () => {
    const ks = generateKeyString();
    const p = new Uint8Array(await (await encryptPackage({ kind: 'text', data: new Blob(['integrity']), meta: {}, key: { type: 'key', raw: parseKeyString(ks) } })).arrayBuffer());
    p[p.length - 5] ^= 1;
    const b = new Blob([p]);
    try { await decryptPackage(b, await keyFromRaw((await parseHeader(b)).header, parseKeyString(ks))); return false; } catch { return true; }
  });
  await check('Random key + text armor round-trip', async () => {
    const ks = generateKeyString();
    const s = await armor(await encryptPackage({ kind: 'text', data: new Blob(['سلام CipherVault']), meta: {}, key: { type: 'key', raw: parseKeyString(ks) } }));
    const b = dearmor(s);
    return (await (await decryptPackage(b, await keyFromRaw((await parseHeader(b)).header, parseKeyString(ks)))).data.text()) === 'سلام CipherVault';
  });
  await check('RSA-OAEP-3072 multi-recipient envelope', async () => {
    const [a, b] = await Promise.all([generateRsaPair(), generateRsaPair()]);
    const sa = new Uint8Array(await crypto.subtle.exportKey('spki', a.publicKey));
    const sb = new Uint8Array(await crypto.subtle.exportKey('spki', b.publicKey));
    const p = await encryptPackage({ kind: 'text', data: new Blob(['multi']), meta: {}, key: { type: 'recipients', recipients: [{ spki: sa }, { spki: sb }] } });
    const r = await decryptPackage(p, await keyFromPrivate((await parseHeader(p)).header, [{ fp: await publicFingerprint(sb), key: b.privateKey }]));
    return (await r.data.text()) === 'multi';
  });
  await check('Identity envelopes: recipient opens, outsider blocked, IDs hidden', async () => {
    const [a, b, c] = await Promise.all([createIdentityKeys(), createIdentityKeys(), createIdentityKeys()]);
    const p = await encryptPackage({ kind: 'text', data: new Blob(['id']), meta: {}, key: { type: 'identities', recipients: [{ id: a.id, spki: a.spki }, { id: b.id, spki: b.spki }] } });
    const h = (await parseHeader(p)).header;
    const txt = await armor(p);
    let blocked = false;
    try { await keyFromIdentity(h, c.id, c.privateKey); } catch { blocked = true; }
    const r = await decryptPackage(p, await keyFromIdentity(h, b.id, b.privateKey));
    return (await r.data.text()) === 'id' && blocked && !txt.includes(a.id) && !new TextDecoder().decode(new Uint8Array(await p.arrayBuffer())).includes(b.id);
  });
  await check('Capsule bundle & expiry enforcement', async () => {
    const cap = await openCapsule(buildCapsule('t', '', [], [new File(['x'], 'x.txt')]));
    const ks = generateKeyString();
    const p = await encryptPackage({ kind: 'text', data: new Blob(['e']), meta: { exp: Date.now() - 1000 }, key: { type: 'key', raw: parseKeyString(ks) } });
    let expired = false;
    try { await decryptPackage(p, await keyFromRaw((await parseHeader(p)).header, parseKeyString(ks))); } catch (e) { expired = (e as Error).message === 'EXPIRED'; }
    return cap.files.length === 1 && expired;
  });
  await check('SHA-256 known-answer test', async () => (await sha256Blob(new Blob(['abc']))) === 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  return out;
}

export function SelfTest() {
  const t = useT();
  const [results, setResults] = useState<Result[] | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <Panel
      title={t('Engine self-test', 'آزمون خودکار موتور')}
      actions={<Button size="sm" variant="outline" disabled={busy} onClick={async () => { setBusy(true); setResults(await runTests()); setBusy(false); }}>
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <FlaskConical className="h-4 w-4" />}{t('Run in this browser', 'اجرا در این مرورگر')}
      </Button>}
    >
      {!results ? (
        <p className="text-sm text-muted-foreground">{t('Verify that encryption, decryption, tamper detection, RSA envelopes and hashing work correctly in your browser, using throwaway test data.', 'با داده آزمایشی موقت بررسی کنید که رمزنگاری، رمزگشایی، تشخیص دستکاری، پاکت‌های RSA و هش در مرورگر شما درست کار می‌کنند.')}</p>
      ) : (
        <ul className="space-y-1.5">
          {results.map(r => (
            <li key={r.name} className="flex items-center gap-2 text-sm" dir="ltr">
              {r.ok ? <CheckCircle2 className="h-4 w-4 text-emerald-500" /> : <XCircle className="h-4 w-4 text-destructive" />}{r.name}
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
