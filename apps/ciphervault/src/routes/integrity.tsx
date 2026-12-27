import { createFileRoute } from '@tanstack/react-router';
import { CheckCircle2, Download, FileCheck2, XCircle } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@project/components/ui/button';
import { Input } from '@project/components/ui/input';
import { Label } from '@project/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@project/components/ui/tabs';
import { sha256Blob } from '../lib/crypto/primitives';
import { formatBytes } from '../lib/crypto/bytes';
import { downloadText, stamp } from '../lib/download';
import { useT } from '../lib/i18n';
import { logHistory } from '../lib/store';
import { CopyButton, Notice, PageHeader, Panel, ProgressBar, useTask } from '../components/kit';
import { FileDrop, FileRow } from '../components/FileDrop';

export const Route = createFileRoute('/integrity')({
  head: () => ({ meta: [{ title: 'File Integrity Checker - CipherVault' }] }),
  component: IntegrityPage,
});

type Hashed = { file: File; hash: string };

function useHasher() {
  const task = useTask();
  const hash = async (file: File) => {
    const h = await task.run((p, signal) => sha256Blob(file, p, signal));
    await logHistory({ op: 'hash', feature: 'integrity', name: file.name, size: file.size, status: h ? 'success' : 'failed' });
    return h ? { file, hash: h } : null;
  };
  return { task, hash };
}

function Verdict({ same }: { same: boolean }) {
  const t = useT();
  return same ? (
    <div className="flex items-center gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm font-medium"><CheckCircle2 className="h-5 w-5 text-emerald-500" />{t('Identical: the SHA-256 hashes match.', 'یکسان: هش‌های SHA-256 مطابقت دارند.')}</div>
  ) : (
    <div className="flex items-center gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm font-medium"><XCircle className="h-5 w-5 text-destructive" />{t('Different: the contents do not match.', 'متفاوت: محتوا مطابقت ندارد.')}</div>
  );
}

function HashOne() {
  const t = useT();
  const { task, hash } = useHasher();
  const [res, setRes] = useState<Hashed | null>(null);
  const report = (r: Hashed) => `CipherVault SHA-256 report\nGenerated: ${new Date().toISOString()}\nFile: ${r.file.name}\nSize: ${r.file.size} bytes\nSHA-256: ${r.hash}\n`;
  return (
    <Panel>
      <FileDrop onFiles={async fs => setRes(await hash(fs[0]))} />
      {task.busy && <div className="mt-4"><ProgressBar value={task.progress ?? 0} label={t('Hashing...', 'در حال محاسبه هش...')} onCancel={task.cancel} /></div>}
      {res && (
        <div className="mt-4 space-y-3">
          <FileRow name={res.file.name} size={res.file.size} mime={res.file.type} />
          <div className="rounded-xl bg-muted p-3 font-mono text-xs break-all" dir="ltr">{res.hash}</div>
          <div className="flex flex-wrap gap-2">
            <CopyButton text={res.hash} label={t('Copy hash', 'کپی هش')} />
            <Button variant="outline" size="sm" onClick={() => downloadText(report(res), `sha256-report-${stamp()}.txt`)}><Download className="h-4 w-4" />{t('Download report', 'دانلود گزارش')}</Button>
          </div>
        </div>
      )}
    </Panel>
  );
}

function CompareFiles() {
  const t = useT();
  const { task, hash } = useHasher();
  const [a, setA] = useState<Hashed | null>(null);
  const [b, setB] = useState<Hashed | null>(null);
  const slot = (v: Hashed | null, set: (h: Hashed | null) => void, label: string) => (
    <div className="space-y-2">
      <Label>{label}</Label>
      {v ? (
        <>
          <FileRow name={v.file.name} size={v.file.size} mime={v.file.type} onRemove={() => set(null)} />
          <div className="font-mono text-[11px] break-all text-muted-foreground" dir="ltr">{v.hash}</div>
        </>
      ) : <FileDrop compact onFiles={async fs => set(await hash(fs[0]))} />}
    </div>
  );
  return (
    <Panel>
      <div className="grid gap-4 md:grid-cols-2">
        {slot(a, setA, t('File A', 'فایل A'))}
        {slot(b, setB, t('File B', 'فایل B'))}
      </div>
      {task.busy && <div className="mt-4"><ProgressBar value={task.progress ?? 0} label={t('Hashing...', 'در حال محاسبه هش...')} onCancel={task.cancel} /></div>}
      {a && b && <div className="mt-4"><Verdict same={a.hash === b.hash} />{a.file.size !== b.file.size && <p className="mt-2 text-xs text-muted-foreground">{formatBytes(a.file.size)} vs {formatBytes(b.file.size)}</p>}</div>}
    </Panel>
  );
}

function CompareHashes() {
  const t = useT();
  const [x, setX] = useState('');
  const [y, setY] = useState('');
  const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, '');
  const valid = (s: string) => /^[0-9a-f]{64}$/.test(norm(s));
  return (
    <Panel>
      <div className="space-y-3">
        <div className="space-y-1.5"><Label htmlFor="h1">{t('Hash 1', 'هش ۱')}</Label><Input id="h1" value={x} onChange={e => setX(e.target.value)} className="font-mono text-xs" dir="ltr" /></div>
        <div className="space-y-1.5"><Label htmlFor="h2">{t('Hash 2', 'هش ۲')}</Label><Input id="h2" value={y} onChange={e => setY(e.target.value)} className="font-mono text-xs" dir="ltr" /></div>
        {x && y && (valid(x) && valid(y) ? <Verdict same={norm(x) === norm(y)} /> : <p className="text-xs text-destructive">{t('Enter two 64-character hexadecimal SHA-256 hashes.', 'دو هش SHA-256 شصت‌وچهار نویسه‌ای هگزادسیمال وارد کنید.')}</p>)}
      </div>
    </Panel>
  );
}

function IntegrityPage() {
  const t = useT();
  return (
    <>
      <PageHeader icon={FileCheck2} title={t('File Integrity Checker', 'بررسی یکپارچگی فایل')} desc={t('Calculate SHA-256 fingerprints locally and check whether files are byte-for-byte identical.', 'اثرانگشت SHA-256 را به‌صورت محلی محاسبه کنید و یکسان بودن فایل‌ها را بررسی کنید.')} />
      <div className="mx-auto max-w-3xl space-y-6">
        <Tabs defaultValue="one">
          <TabsList className="mb-4 h-auto flex-wrap">
            <TabsTrigger value="one">{t('Hash a file', 'هش یک فایل')}</TabsTrigger>
            <TabsTrigger value="files">{t('Compare files', 'مقایسه فایل‌ها')}</TabsTrigger>
            <TabsTrigger value="hashes">{t('Compare hashes', 'مقایسه هش‌ها')}</TabsTrigger>
          </TabsList>
          <TabsContent value="one"><HashOne /></TabsContent>
          <TabsContent value="files"><CompareFiles /></TabsContent>
          <TabsContent value="hashes"><CompareHashes /></TabsContent>
        </Tabs>
        <Notice>{t('A matching hash shows with very high confidence that two files have identical contents. It does not prove who created or sent a file; for that you need a trusted channel or digital signatures.', 'هش یکسان با اطمینان بسیار بالا نشان می‌دهد محتوای دو فایل یکسان است. اما ثابت نمی‌کند چه کسی فایل را ساخته یا فرستاده است؛ برای آن به کانال مطمئن یا امضای دیجیتال نیاز دارید.')}</Notice>
      </div>
    </>
  );
}
