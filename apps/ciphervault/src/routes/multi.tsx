import { createFileRoute, Link } from '@tanstack/react-router';
import { Lock, RotateCcw, Unlock, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@project/components/ui/button';
import { Checkbox } from '@project/components/ui/checkbox';
import { Textarea } from '@project/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@project/components/ui/tabs';
import { armor, encryptPackage } from '../lib/crypto/package';
import { b64decode } from '../lib/crypto/bytes';
import { formatFingerprint } from '../lib/crypto/primitives';
import { safeFilename, stamp } from '../lib/download';
import { useT } from '../lib/i18n';
import { listContacts, listKeys, logHistory, type PairKey } from '../lib/store';
import { EmptyState, Notice, PageHeader, Panel, ProgressBar, useTask } from '../components/kit';
import { FileDrop, FileRow } from '../components/FileDrop';
import { ShareActions } from '../components/ShareActions';
import { PackageInput, type LoadedPackage } from '../components/PackageInput';
import { Unlocker, type Decrypted } from '../components/Unlocker';
import { ResultView } from '../components/ResultView';

export const Route = createFileRoute('/multi')({
  head: () => ({ meta: [{ title: 'Multi-Recipient Encryption - CipherVault' }] }),
  component: MultiPage,
});

function MultiPage() {
  const t = useT();
  return (
    <>
      <PageHeader icon={Users} title={t('Multi-Recipient Encryption', 'رمزنگاری چند گیرنده')} desc={t('Hybrid encryption: one random AES-256 content key, wrapped separately for each recipient with RSA-OAEP-3072 (SHA-256).', 'رمزنگاری ترکیبی: یک کلید محتوای تصادفی AES-256 که برای هر گیرنده جداگانه با RSA-OAEP-3072 (SHA-256) بسته‌بندی می‌شود.')} />
      <Tabs defaultValue="encrypt">
        <TabsList className="mb-6">
          <TabsTrigger value="encrypt" className="gap-2"><Lock className="h-4 w-4" />{t('Encrypt for recipients', 'رمزنگاری برای گیرندگان')}</TabsTrigger>
          <TabsTrigger value="decrypt" className="gap-2"><Unlock className="h-4 w-4" />{t('Decrypt with my key', 'رمزگشایی با کلید من')}</TabsTrigger>
        </TabsList>
        <TabsContent value="encrypt"><MultiEncrypt /></TabsContent>
        <TabsContent value="decrypt"><MultiDecrypt /></TabsContent>
      </Tabs>
    </>
  );
}

type Candidate = { id: string; label: string; spki: string; fp: string; own: boolean };

function MultiEncrypt() {
  const t = useT();
  const [cands, setCands] = useState<Candidate[] | null>(null);
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [text, setText] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [out, setOut] = useState<{ blob: Blob; name: string; text?: string } | null>(null);
  const task = useTask();

  useEffect(() => {
    Promise.all([listContacts(), listKeys()]).then(([cs, ks]) => {
      const own = ks.filter((k): k is PairKey => k.type === 'pair').map(k => ({ id: k.id, label: k.label, spki: k.spki, fp: k.fp, own: true }));
      setCands([...cs.map(c => ({ id: c.id, label: c.label, spki: c.spki, fp: c.fp, own: false })), ...own]);
    });
  }, []);

  const encrypt = async () => {
    const recips = (cands ?? []).filter(c => sel.has(c.id));
    if (!recips.length) return toast.error(t('Select at least one recipient.', 'حداقل یک گیرنده انتخاب کنید.'));
    if (!text && !file) return toast.error(t('Add a message or a file.', 'یک پیام یا فایل اضافه کنید.'));
    const res = await task.run(async (p, signal) => {
      const blob = await encryptPackage({
        kind: file ? 'file' : 'text', data: file ?? new Blob([text]), signal, onProgress: p,
        meta: file ? { name: file.name, mime: file.type || 'application/octet-stream' } : { mime: 'text/plain;charset=utf-8' },
        key: { type: 'recipients', recipients: recips.map(r => ({ label: r.label, spki: b64decode(r.spki) })) },
      });
      return { blob, name: file ? safeFilename(file.name) + '.cvlt' : `multi-${stamp()}.cvlt`, text: blob.size < 200_000 ? await armor(blob) : undefined };
    });
    await logHistory({ op: 'encrypt', feature: 'multi-recipient', name: file?.name, size: file?.size ?? text.length, status: res ? 'success' : 'failed' });
    if (res) { setOut(res); toast.success(t(`Encrypted for ${recips.length} recipient(s)`, `برای ${recips.length} گیرنده رمزنگاری شد`)); }
  };

  if (cands && !cands.length) {
    return <EmptyState icon={Users} title={t('No recipients yet', 'هنوز گیرنده‌ای ندارید')} desc={t('Import trusted public keys or generate your own key pair in the Key Manager.', 'کلیدهای عمومی مورد اعتماد را وارد کنید یا در مدیریت کلید جفت‌کلید خود را بسازید.')} action={<Button asChild><Link to="/keys">{t('Open Key Manager', 'باز کردن مدیریت کلید')}</Link></Button>} />;
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
      <div className="space-y-6">
        <Panel title={t('Content', 'محتوا')}>
          {file ? <FileRow name={file.name} size={file.size} mime={file.type} onRemove={() => setFile(null)} /> : (
            <div className="space-y-3">
              <Textarea value={text} onChange={e => setText(e.target.value)} rows={6} dir="auto" placeholder={t('Message for your recipients, or choose a file', 'پیام برای گیرندگان، یا فایلی انتخاب کنید')} />
              {!text && <FileDrop compact onFiles={fs => setFile(fs[0])} />}
            </div>
          )}
          <div className="mt-4 flex justify-end"><Button onClick={encrypt} disabled={task.busy}><Lock className="h-4 w-4" />{t('Encrypt', 'رمزنگاری')} ({sel.size})</Button></div>
          {task.busy && <div className="mt-4"><ProgressBar value={task.progress ?? 0} label={t('Wrapping keys and encrypting...', 'در حال بسته‌بندی کلیدها و رمزنگاری...')} onCancel={task.cancel} /></div>}
        </Panel>
        {out && <Panel title={t('Encrypted package', 'بسته رمزنگاری‌شده')}><ShareActions blob={out.blob} filename={out.name} text={out.text} /></Panel>}
      </div>
      <Panel title={t('Recipients', 'گیرندگان')}>
        <div className="space-y-2">
          {(cands ?? []).map(c => (
            <label key={c.id} className="flex cursor-pointer items-start gap-3 rounded-xl border border-border p-3 hover:bg-muted/40">
              <Checkbox checked={sel.has(c.id)} onCheckedChange={v => setSel(s => { const n = new Set(s); if (v) n.add(c.id); else n.delete(c.id); return n; })} className="mt-0.5" />
              <div className="min-w-0">
                <div className="truncate text-sm font-medium" dir="auto">{c.label}{c.own && <span className="ms-2 text-xs text-primary">{t('(you)', '(شما)')}</span>}</div>
                <div className="truncate font-mono text-[11px] text-muted-foreground">{formatFingerprint(c.fp)}</div>
              </div>
            </label>
          ))}
        </div>
        <div className="mt-4"><Notice>{t('Verify fingerprints with recipients through a trusted channel before relying on a public key. Include yourself to be able to reopen the package.', 'پیش از اتکا به یک کلید عمومی، اثرانگشت را از طریق کانالی مطمئن با گیرنده تطبیق دهید. خودتان را هم اضافه کنید تا بتوانید بسته را دوباره باز کنید.')}</Notice></div>
      </Panel>
    </div>
  );
}

function MultiDecrypt() {
  const t = useT();
  const [pkg, setPkg] = useState<LoadedPackage | null>(null);
  const [res, setRes] = useState<Decrypted | null>(null);
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Notice tone="warn">{t('Private keys never leave this browser. Back them up from the Key Manager: if you lose your private key, packages addressed to it cannot be recovered.', 'کلیدهای خصوصی هرگز از این مرورگر خارج نمی‌شوند. از مدیریت کلید از آن‌ها پشتیبان بگیرید: اگر کلید خصوصی را گم کنید، بسته‌های مربوط به آن قابل بازیابی نیستند.')}</Notice>
      {!pkg && <Panel title={t('Encrypted package', 'بسته رمزنگاری‌شده')}><PackageInput onLoad={setPkg} /></Panel>}
      {pkg && !res && <Panel title={t('Unlock with your private key', 'باز کردن با کلید خصوصی')} actions={<Button size="sm" variant="ghost" onClick={() => setPkg(null)}><RotateCcw className="h-4 w-4" /></Button>}><Unlocker blob={pkg.blob} header={pkg.header} feature="multi-recipient" onResult={setRes} /></Panel>}
      {res && <Panel title={t('Decrypted and verified', 'رمزگشایی و تأیید شد')} actions={<Button size="sm" variant="outline" onClick={() => { setPkg(null); setRes(null); }}><RotateCcw className="h-4 w-4" /></Button>}><ResultView result={res} onInner={() => {}} /></Panel>}
    </div>
  );
}
