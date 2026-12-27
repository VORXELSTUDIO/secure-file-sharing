import { KeyRound, ShieldCheck, Unlock, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '@project/components/ui/button';
import { Input } from '@project/components/ui/input';
import { Label } from '@project/components/ui/label';
import { Badge } from '@project/components/ui/badge';
import { decryptPackage, findIdentityEnvelope, keyFromIdentity, keyFromPassword, keyFromPrivate, keyFromRaw, type Header, type Meta } from '../lib/crypto/package';
import { parseKeyString, formatFingerprint } from '../lib/crypto/primitives';
import { formatBytes } from '../lib/crypto/bytes';
import { listKeys, logHistory, type PairKey, type SymKey } from '../lib/store';
import { useT } from '../lib/i18n';
import { getIdentity, type Identity } from '../lib/identityStore';
import { formatId } from '../lib/crypto/identity';
import { PasswordField } from './PasswordField';
import { Notice, ProgressBar, Stat, useTask } from './kit';

export type Decrypted = { header: Header; meta: Meta; data: Blob };

export function kindLabel(k: Header['k'], t: (a: string, b: string) => string) {
  return ({
    text: t('Text message', 'پیام متنی'),
    file: t('File', 'فایل'),
    capsule: t('Secure Capsule', 'کپسول امن'),
    dual: t('Dual Lock (outer layer)', 'قفل دوگانه (لایه بیرونی)'),
    keybackup: t('Key backup', 'پشتیبان کلید'),
    notes: t('Notes export', 'خروجی یادداشت‌ها'),
    identity: t('Identity backup', 'پشتیبان هویت'),
  } as const)[k];
}

/** Shows package info and the right unlock form for its key type, then decrypts. */
export function Unlocker({ blob, header, feature, onResult }: { blob: Blob; header: Header; feature: string; onResult: (r: Decrypted) => void }) {
  const t = useT();
  const task = useTask();
  const [password, setPassword] = useState('');
  const [keyStr, setKeyStr] = useState('');
  const [syms, setSyms] = useState<SymKey[]>([]);
  const [pairs, setPairs] = useState<PairKey[]>([]);
  const [expired, setExpired] = useState(false);
  const [me, setMe] = useState<Identity | null>(null);
  const [addressed, setAddressed] = useState<boolean | null>(null);

  useEffect(() => {
    listKeys().then(ks => {
      const s = ks.filter((k): k is SymKey => k.type === 'sym');
      setSyms(s);
      setPairs(ks.filter((k): k is PairKey => k.type === 'pair'));
      if (header.kdf.t === 'key') {
        const kid = header.kdf.kid;
        const match = s.find(k => k.kid === kid);
        if (match) setKeyStr(match.key);
      }
    });
    if (header.kdf.t === 'id') {
      getIdentity().then(async i => {
        setMe(i ?? null);
        setAddressed(i ? !!(await findIdentityEnvelope(header, i.uid)) : false);
      });
    }
  }, [header]);

  const kdf = header.kdf;
  const myFps = new Set(pairs.map(p => p.fp));
  const matchingRecipients = kdf.t === 'rsa' ? kdf.r.filter(r => myFps.has(r.f)) : [];

  const unlock = async () => {
    setExpired(false);
    const res = await task.run(async (p, signal) => {
      const key =
        kdf.t === 'pw' ? await keyFromPassword(header, password)
        : kdf.t === 'key' ? await keyFromRaw(header, parseKeyString(keyStr))
        : kdf.t === 'id' ? await (me ? keyFromIdentity(header, me.uid, me.privateKey) : Promise.reject(new Error('NO_IDENTITY')))
        : await keyFromPrivate(header, pairs.map(x => ({ fp: x.fp, key: x.privateKey })));
      return decryptPackage(blob, key, { onProgress: p, signal });
    }, code => { if (code === 'EXPIRED') setExpired(true); });
    await logHistory({ op: 'decrypt', feature, name: res?.meta.name ?? res?.meta.title, size: blob.size, status: res ? 'success' : 'failed' });
    if (res) { setPassword(''); onResult(res); }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="secondary" className="gap-1"><ShieldCheck className="h-3 w-3" />AES-256-GCM</Badge>
        <Badge variant="outline">{kindLabel(header.k, t)}</Badge>
        <Badge variant="outline">CVLT v{header.v}</Badge>
      </div>
      <div className="grid gap-2 sm:grid-cols-3">
        <Stat label={t('Package size', 'اندازه بسته')} value={formatBytes(blob.size)} />
        <Stat label={t('Protection', 'حفاظت')} value={kdf.t === 'pw' ? 'PBKDF2' : kdf.t === 'key' ? t('Random key', 'کلید تصادفی') : kdf.t === 'id' ? `${t('Identity', 'هویت')} · ${kdf.r.length}` : `RSA-OAEP · ${kdf.r.length}`} />
        <Stat label={t('Chunks', 'قطعات')} value={header.n} />
      </div>
      {header.ad && <Notice>{t('Public label', 'برچسب عمومی')}: <span className="font-medium" dir="auto">{header.ad}</span></Notice>}

      {kdf.t === 'pw' && <PasswordField label={t('Password', 'رمز عبور')} value={password} onChange={setPassword} autoFocus />}
      {kdf.t === 'key' && (
        <div className="space-y-1.5">
          <Label htmlFor="unlock-key" className="flex items-center gap-2"><KeyRound className="h-3.5 w-3.5" />{t('Decryption key', 'کلید رمزگشایی')}</Label>
          <Input id="unlock-key" value={keyStr} onChange={e => setKeyStr(e.target.value)} placeholder="cvk1_..." className="font-mono text-xs" spellCheck={false} autoComplete="off" />
          <p className="text-xs text-muted-foreground">
            {t('Key ID', 'شناسه کلید')}: <span className="font-mono">{kdf.kid}</span>
            {syms.some(s => s.kid === kdf.kid) && ' · ' + t('matched a saved key', 'با کلید ذخیره‌شده مطابقت دارد')}
          </p>
        </div>
      )}
      {kdf.t === 'rsa' && (
        <div className="space-y-2">
          <Label className="flex items-center gap-2"><Users className="h-3.5 w-3.5" />{t('Recipients', 'گیرندگان')}</Label>
          <div className="space-y-1.5">
            {kdf.r.map(r => (
              <div key={r.f} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-muted/60 px-3 py-2 text-xs">
                <span className="font-medium" dir="auto">{r.n || t('Recipient', 'گیرنده')}</span>
                <span className="font-mono text-muted-foreground">{formatFingerprint(r.f).slice(0, 19)}...</span>
                {myFps.has(r.f) && <Badge className="h-5">{t('You', 'شما')}</Badge>}
              </div>
            ))}
          </div>
          {!matchingRecipients.length && <Notice tone="warn">{t('None of the key pairs in your Key Manager is a recipient. Import the right private key backup first.', 'هیچ‌یک از جفت‌کلیدهای شما گیرنده نیست. ابتدا پشتیبان کلید خصوصی مناسب را وارد کنید.')}</Notice>}
        </div>
      )}
      {kdf.t === 'id' && (
        !me ? <Notice tone="warn">{t('This package is encrypted to CipherVault identities. Create or restore your identity on the Identity page to open it.', 'این بسته برای هویت‌های CipherVault رمزنگاری شده است. برای باز کردن، هویت خود را در صفحه هویت بسازید یا بازیابی کنید.')}</Notice>
        : addressed ? <Notice tone="ok">{t('Your identity', 'هویت شما')} <span className="font-mono text-xs" dir="ltr">{formatId(me.uid)}</span> {t('has an envelope in this package. Your private key will open it.', 'در این بسته پاکت دارد. کلید خصوصی شما آن را باز می‌کند.')}</Notice>
        : addressed === false ? <Notice tone="warn">{t('Your identity is not one of the recipients. Only the selected recipients\u2019 private keys can open it.', 'هویت شما جزو گیرندگان نیست. فقط کلید خصوصی گیرندگان انتخاب‌شده آن را باز می‌کند.')}</Notice> : null
      )}
      {expired && <Notice tone="warn">{t('This package has expired. CipherVault will not open it. (Expiry is enforced by this app, not by remote deletion.)', 'این بسته منقضی شده و CipherVault آن را باز نمی‌کند. (انقضا توسط این برنامه اعمال می‌شود، نه با حذف از راه دور.)')}</Notice>}
      {task.busy ? (
        <ProgressBar value={task.progress ?? 0} label={t('Verifying and decrypting...', 'در حال تأیید و رمزگشایی...')} onCancel={task.cancel} />
      ) : (
        <Button onClick={unlock} disabled={(kdf.t === 'pw' && !password) || (kdf.t === 'key' && !keyStr) || (kdf.t === 'rsa' && !matchingRecipients.length) || (kdf.t === 'id' && !addressed)}>
          <Unlock className="h-4 w-4" />{t('Decrypt', 'رمزگشایی')}
        </Button>
      )}
    </div>
  );
}
