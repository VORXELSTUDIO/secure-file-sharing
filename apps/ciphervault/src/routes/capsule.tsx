import { createFileRoute } from '@tanstack/react-router';
import { Boxes, Lock, Plus, RotateCcw, Trash2, Unlock } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@project/components/ui/button';
import { Input } from '@project/components/ui/input';
import { Label } from '@project/components/ui/label';
import { Textarea } from '@project/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@project/components/ui/tabs';
import { buildCapsule, type CapsuleMessage } from '../lib/crypto/capsule';
import { armor, encryptPackage } from '../lib/crypto/package';
import { formatBytes, te } from '../lib/crypto/bytes';
import { safeFilename, stamp } from '../lib/download';
import { useT } from '../lib/i18n';
import { logHistory } from '../lib/store';
import { uid } from '../lib/idb';
import { PageHeader, Panel, ProgressBar, Stat, useTask } from '../components/kit';
import { FileDrop, FileRow } from '../components/FileDrop';
import { buildKeySpec } from '../components/KeySourcePicker';
import { expiryTimestamp } from '../components/ExpiryField';
import { defaultOptions, EncryptOptionsPanel } from '../components/encrypt/EncryptOptions';
import { ShareActions } from '../components/ShareActions';
import { PackageInput, type LoadedPackage } from '../components/PackageInput';
import { Unlocker, type Decrypted } from '../components/Unlocker';
import { ResultView } from '../components/ResultView';

export const Route = createFileRoute('/capsule')({
  head: () => ({ meta: [{ title: 'Secure Capsule - CipherVault' }] }),
  component: CapsulePage,
});

function CapsulePage() {
  const t = useT();
  return (
    <>
      <PageHeader icon={Boxes} title={t('Secure Capsule', 'کپسول امن')} desc={t('Bundle messages, photos, videos, audio and documents into one encrypted package.', 'پیام‌ها، عکس‌ها، ویدیوها، صوت و اسناد را در یک بسته رمزنگاری‌شده جمع کنید.')} />
      <Tabs defaultValue="create">
        <TabsList className="mb-6">
          <TabsTrigger value="create" className="gap-2"><Lock className="h-4 w-4" />{t('Create', 'ساخت')}</TabsTrigger>
          <TabsTrigger value="open" className="gap-2"><Unlock className="h-4 w-4" />{t('Open', 'باز کردن')}</TabsTrigger>
        </TabsList>
        <TabsContent value="create"><CreateCapsule /></TabsContent>
        <TabsContent value="open"><OpenCapsule /></TabsContent>
      </Tabs>
    </>
  );
}

function CreateCapsule() {
  const t = useT();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [messages, setMessages] = useState<CapsuleMessage[]>([{ id: uid(), title: '', body: '' }]);
  const [files, setFiles] = useState<File[]>([]);
  const [opts, setOpts] = useState(defaultOptions);
  const [out, setOut] = useState<{ blob: Blob; name: string; text?: string } | null>(null);
  const task = useTask();
  const msgs = messages.filter(m => m.body.trim());
  const total = files.reduce((s, f) => s + f.size, 0) + msgs.reduce((s, m) => s + te.encode(m.body + m.title).length, 0);

  const encrypt = async () => {
    if (!title.trim()) return toast.error(t('Give the capsule a title.', 'برای کپسول عنوانی بنویسید.'));
    if (!msgs.length && !files.length) return toast.error(t('Add at least one message or file.', 'حداقل یک پیام یا فایل اضافه کنید.'));
    const spec = buildKeySpec(opts.source, t);
    if (typeof spec === 'string') return toast.error(spec);
    const res = await task.run(async (p, signal) => {
      const data = buildCapsule(title.trim(), description.trim(), msgs, files);
      const blob = await encryptPackage({ kind: 'capsule', data, meta: { title: title.trim(), exp: expiryTimestamp(opts.expiry) }, key: spec, publicLabel: opts.label, onProgress: p, signal });
      return { blob, name: `${safeFilename(title.trim())}-${stamp()}.cvlt`, text: blob.size < 200_000 ? await armor(blob) : undefined };
    });
    await logHistory({ op: 'encrypt', feature: 'capsule', name: title, size: total, status: res ? 'success' : 'failed' });
    if (res) { setOut(res); toast.success(t('Capsule sealed', 'کپسول مهر و موم شد')); }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
      <div className="space-y-6">
        <Panel title={t('Capsule details', 'جزئیات کپسول')}>
          <div className="space-y-3">
            <div className="space-y-1.5"><Label htmlFor="cap-title">{t('Title', 'عنوان')} *</Label><Input id="cap-title" value={title} onChange={e => setTitle(e.target.value)} dir="auto" maxLength={120} placeholder={t('e.g. Site audit evidence - Plant 3', 'مثلاً مدارک بازرسی - کارخانه ۳')} /></div>
            <div className="space-y-1.5"><Label htmlFor="cap-desc">{t('Description (optional)', 'توضیحات (اختیاری)')}</Label><Textarea id="cap-desc" value={description} onChange={e => setDescription(e.target.value)} rows={2} dir="auto" /></div>
            <p className="text-xs text-muted-foreground">{t('Title and description are encrypted inside the capsule.', 'عنوان و توضیحات درون کپسول رمزنگاری می‌شوند.')}</p>
          </div>
        </Panel>
        <Panel title={t('Messages', 'پیام‌ها')} actions={<Button size="sm" variant="outline" onClick={() => setMessages(m => [...m, { id: uid(), title: '', body: '' }])}><Plus className="h-4 w-4" />{t('Add message', 'افزودن پیام')}</Button>}>
          <div className="space-y-3">
            {messages.map((m, i) => (
              <div key={m.id} className="space-y-2 rounded-xl border border-border p-3">
                <div className="flex gap-2">
                  <Input value={m.title} onChange={e => setMessages(ms => ms.map(x => x.id === m.id ? { ...x, title: e.target.value } : x))} placeholder={`${t('Message', 'پیام')} ${i + 1} - ${t('title', 'عنوان')}`} dir="auto" />
                  <Button variant="ghost" size="icon" onClick={() => setMessages(ms => ms.filter(x => x.id !== m.id))} aria-label={t('Remove', 'حذف')}><Trash2 className="h-4 w-4" /></Button>
                </div>
                <Textarea value={m.body} onChange={e => setMessages(ms => ms.map(x => x.id === m.id ? { ...x, body: e.target.value } : x))} rows={3} dir="auto" placeholder={t('Message text', 'متن پیام')} />
              </div>
            ))}
          </div>
        </Panel>
        <Panel title={t('Attachments', 'پیوست‌ها')}>
          <FileDrop multiple compact onFiles={fs => setFiles(f => [...f, ...fs])} />
          <div className="mt-3 space-y-2">{files.map((f, i) => <FileRow key={i} name={f.name} size={f.size} mime={f.type} onRemove={() => setFiles(fs => fs.filter((_, j) => j !== i))} />)}</div>
        </Panel>
        <Panel title={t('Preview', 'پیش‌نمایش')}>
          <div className="grid gap-2 sm:grid-cols-3">
            <Stat label={t('Messages', 'پیام‌ها')} value={msgs.length} />
            <Stat label={t('Files', 'فایل‌ها')} value={files.length} />
            <Stat label={t('Total size', 'حجم کل')} value={formatBytes(total)} />
          </div>
          <div className="mt-4 flex justify-end"><Button onClick={encrypt} disabled={task.busy}><Lock className="h-4 w-4" />{t('Seal capsule', 'مهر و موم کپسول')}</Button></div>
          {task.busy && <div className="mt-4"><ProgressBar value={task.progress ?? 0} label={t('Encrypting capsule...', 'در حال رمزنگاری کپسول...')} onCancel={task.cancel} /></div>}
        </Panel>
        {out && <Panel title={t('Sealed capsule', 'کپسول مهر و موم شده')}><ShareActions blob={out.blob} filename={out.name} text={out.text} /></Panel>}
      </div>
      <EncryptOptionsPanel value={opts} onChange={setOpts} />
    </div>
  );
}

function OpenCapsule() {
  const t = useT();
  const [pkg, setPkg] = useState<LoadedPackage | null>(null);
  const [res, setRes] = useState<Decrypted | null>(null);
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {!pkg && <Panel title={t('Import capsule', 'وارد کردن کپسول')}><PackageInput accept={['capsule']} onLoad={setPkg} /></Panel>}
      {pkg && !res && <Panel title={t('Unlock capsule', 'باز کردن کپسول')} actions={<Button size="sm" variant="ghost" onClick={() => setPkg(null)}><RotateCcw className="h-4 w-4" /></Button>}><Unlocker blob={pkg.blob} header={pkg.header} feature="capsule" onResult={setRes} /></Panel>}
      {res && <Panel title={t('Capsule contents', 'محتوای کپسول')} actions={<Button size="sm" variant="outline" onClick={() => { setPkg(null); setRes(null); }}><RotateCcw className="h-4 w-4" />{t('Open another', 'باز کردن دیگری')}</Button>}><ResultView result={res} onInner={() => {}} /></Panel>}
    </div>
  );
}
