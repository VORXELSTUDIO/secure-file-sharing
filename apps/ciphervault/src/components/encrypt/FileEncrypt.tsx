import { armor } from '../../lib/crypto/package';
import { CheckCircle2, Download, Lock } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@project/components/ui/button';
import { encryptPackage } from '../../lib/crypto/package';
import { formatBytes } from '../../lib/crypto/bytes';
import { downloadBlob, safeFilename } from '../../lib/download';
import { useT } from '../../lib/i18n';
import { logHistory } from '../../lib/store';
import { buildKeySpec } from '../KeySourcePicker';
import { expiryTimestamp } from '../ExpiryField';
import { FileDrop, FileRow } from '../FileDrop';
import { Notice, Panel, ProgressBar, useTask } from '../kit';
import { ShareActions } from '../ShareActions';
import { defaultOptions, EncryptOptionsPanel } from './EncryptOptions';

const LARGE = 500 * 1024 * 1024;

export function FileEncrypt() {
  const t = useT();
  const [files, setFiles] = useState<File[]>([]);
  const [opts, setOpts] = useState(defaultOptions);
  const [results, setResults] = useState<{ name: string; blob: Blob }[]>([]);
  const [current, setCurrent] = useState('');
  const task = useTask();
  const total = files.reduce((s, f) => s + f.size, 0);

  const encrypt = async () => {
    if (!files.length) return toast.error(t('Add at least one file.', 'حداقل یک فایل اضافه کنید.'));
    const spec = buildKeySpec(opts.source, t);
    if (typeof spec === 'string') return toast.error(spec);
    const exp = expiryTimestamp(opts.expiry);
    const done: { name: string; blob: Blob }[] = [];
    let cancelled = false;
    await task.run(async (p, signal) => {
      let processed = 0;
      for (const f of files) {
        setCurrent(f.name);
        const blob = await encryptPackage({
          kind: 'file', data: f, meta: { name: f.name, mime: f.type || 'application/octet-stream', exp }, key: spec, publicLabel: opts.label, signal,
          onProgress: d => p(processed + d, total || 1),
        });
        processed += f.size;
        done.push({ name: safeFilename(f.name) + '.cvlt', blob });
        await logHistory({ op: 'encrypt', feature: 'file', name: f.name, size: f.size, status: 'success' });
      }
    }, code => { cancelled = code === 'CANCELLED'; });
    if (done.length < files.length) await logHistory({ op: 'encrypt', feature: 'file', name: files[done.length]?.name, status: cancelled ? 'cancelled' : 'failed' });
    setResults(done);
    setCurrent('');
    if (done.length === files.length) {
      toast.success(t(`${done.length} file(s) encrypted`, `${done.length} فایل رمزنگاری شد`));
      setFiles([]);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
      <div className="space-y-6">
        <Panel title={t('Files', 'فایل‌ها')}>
          <FileDrop multiple onFiles={fs => { setFiles(prev => [...prev, ...fs]); setResults([]); }} hint={t('Images, video, audio, PDF, ZIP, Office or any file. Nothing is uploaded.', 'تصویر، ویدیو، صوت، PDF، ZIP، آفیس یا هر فایلی. چیزی بارگذاری نمی‌شود.')} />
          {files.length > 0 && (
            <div className="mt-4 space-y-2">
              {files.map((f, i) => <FileRow key={i} name={f.name} size={f.size} mime={f.type} onRemove={task.busy ? undefined : () => setFiles(fs => fs.filter((_, j) => j !== i))} />)}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <span className="text-xs text-muted-foreground">{files.length} {t('file(s)', 'فایل')} · {formatBytes(total)}</span>
                <Button onClick={encrypt} disabled={task.busy}><Lock className="h-4 w-4" />{t('Encrypt files', 'رمزنگاری فایل‌ها')}</Button>
              </div>
              {total > LARGE && <Notice tone="warn">{t('Files are read in 1 MB chunks, but the encrypted result is held by the browser until you download it. Very large files (multiple GB) may exceed available memory, especially on phones.', 'فایل‌ها در قطعات ۱ مگابایتی خوانده می‌شوند، اما نتیجه رمزنگاری تا زمان دانلود در مرورگر نگه داشته می‌شود. فایل‌های بسیار بزرگ (چند گیگابایت) ممکن است از حافظه موجود بیشتر شوند، به‌ویژه در تلفن همراه.')}</Notice>}
            </div>
          )}
          {task.busy && <div className="mt-4"><ProgressBar value={task.progress ?? 0} label={`${t('Encrypting', 'در حال رمزنگاری')} ${current}`} onCancel={task.cancel} /></div>}
        </Panel>
        {results.length > 0 && (
          <Panel title={t('Encrypted files', 'فایل‌های رمزنگاری‌شده')} actions={results.length > 1 ? <Button size="sm" variant="outline" onClick={() => results.forEach((r, i) => setTimeout(() => downloadBlob(r.blob, r.name), i * 400))}><Download className="h-4 w-4" />{t('Download all', 'دانلود همه')}</Button> : undefined}>
            <div className="space-y-2">
              {results.length === 1 ? (
                <><FileRow name={results[0].name} size={results[0].blob.size} mime="application/octet-stream" extra={<CheckCircle2 className="h-4 w-4 text-emerald-500" />} /><div className="pt-2"><FileShare blob={results[0].blob} name={results[0].name} /></div></>
              ) : (
                results.map(r => <FileRow key={r.name} name={r.name} size={r.blob.size} extra={<Button size="sm" variant="ghost" onClick={() => downloadBlob(r.blob, r.name)}><Download className="h-4 w-4" /></Button>} />)
              )}
            </div>
          </Panel>
        )}
      </div>
      <EncryptOptionsPanel value={opts} onChange={setOpts} />
    </div>
  );
}

// Files up to 2 MB also get a copyable encrypted code (and a decrypt link when it is small enough).
const CODE_MAX = 2 * 1024 * 1024;
function FileShare({ blob, name }: { blob: Blob; name: string }) {
  const [text, setText] = useState<string | undefined>();
  useEffect(() => {
    let alive = true;
    setText(undefined);
    if (blob.size <= CODE_MAX) armor(blob).then(a => { if (alive) setText(a); });
    return () => { alive = false; };
  }, [blob]);
  return <ShareActions blob={blob} filename={name} text={text} />;
}
