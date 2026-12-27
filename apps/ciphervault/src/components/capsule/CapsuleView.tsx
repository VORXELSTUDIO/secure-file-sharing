import { useEffect, useState } from 'react';
import { Download, MessageSquareText } from 'lucide-react';
import { Button } from '@project/components/ui/button';
import { openCapsule, type CapsuleFileEntry, type CapsuleManifest } from '../../lib/crypto/capsule';
import { formatBytes } from '../../lib/crypto/bytes';
import { downloadBlob, safeFilename } from '../../lib/download';
import { useT } from '../../lib/i18n';
import { CopyButton, Notice } from '../kit';
import { DecryptedFile } from '../FilePreview';

export function CapsuleView({ data }: { data: Blob }) {
  const t = useT();
  const [state, setState] = useState<{ manifest: CapsuleManifest; files: { entry: CapsuleFileEntry; blob: Blob }[] } | null>(null);
  const [err, setErr] = useState(false);
  useEffect(() => {
    openCapsule(data).then(setState).catch(() => setErr(true));
  }, [data]);
  if (err) return <Notice tone="warn">{t('The capsule contents are malformed.', 'محتوای کپسول نامعتبر است.')}</Notice>;
  if (!state) return null;
  const { manifest, files } = state;
  return (
    <div className="space-y-5">
      <div>
        <h3 className="text-lg font-bold" dir="auto">{manifest.title || t('Untitled capsule', 'کپسول بدون عنوان')}</h3>
        {manifest.description && <p className="mt-1 text-sm text-muted-foreground" dir="auto">{manifest.description}</p>}
        <p className="mt-2 text-xs text-muted-foreground">
          {manifest.messages.length} {t('message(s)', 'پیام')} · {files.length} {t('file(s)', 'فایل')} · {formatBytes(data.size)}
        </p>
      </div>
      {manifest.messages.map(m => (
        <div key={m.id} className="rounded-xl border border-border bg-background/40 p-4">
          <div className="mb-2 flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2 text-sm font-semibold"><MessageSquareText className="h-4 w-4 shrink-0 text-primary" /><span className="truncate" dir="auto">{m.title || t('Message', 'پیام')}</span></div>
            <CopyButton text={m.body} size="icon" variant="ghost" />
          </div>
          <p className="whitespace-pre-wrap text-sm" dir="auto">{m.body}</p>
        </div>
      ))}
      {files.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold">{t('Attachments', 'پیوست‌ها')}</span>
            {files.length > 1 && <Button size="sm" variant="outline" onClick={() => files.forEach((f, i) => setTimeout(() => downloadBlob(f.blob, safeFilename(f.entry.name)), i * 400))}><Download className="h-4 w-4" />{t('Extract all', 'استخراج همه')}</Button>}
          </div>
          {files.map((f, i) => <DecryptedFile key={i} name={f.entry.name} mime={f.entry.mime} blob={f.blob} />)}
        </div>
      )}
    </div>
  );
}
