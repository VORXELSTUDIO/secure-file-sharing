import { useEffect, useState } from 'react';
import { Download, Eye } from 'lucide-react';
import { Button } from '@project/components/ui/button';
import { downloadBlob, safeFilename } from '../lib/download';
import { useT } from '../lib/i18n';
import { FileRow } from './FileDrop';

const PREVIEWABLE = /^(image\/(png|jpeg|gif|webp|avif|bmp)|video\/(mp4|webm|ogg)|audio\/|application\/pdf|text\/plain)/;

/** Local object-URL preview of a decrypted blob; revoked when hidden or unmounted. */
export function FilePreview({ blob, mime }: { blob: Blob; mime: string }) {
  const [url, setUrl] = useState('');
  const [text, setText] = useState('');
  useEffect(() => {
    if (mime.startsWith('text/')) {
      blob.slice(0, 200_000).text().then(setText);
      return;
    }
    const u = URL.createObjectURL(new Blob([blob], { type: mime }));
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [blob, mime]);
  if (mime.startsWith('text/')) return <pre className="max-h-80 overflow-auto whitespace-pre-wrap rounded-lg bg-muted p-3 text-xs" dir="auto">{text}</pre>;
  if (!url) return null;
  if (mime.startsWith('image/')) return <img src={url} alt="" className="max-h-[420px] rounded-lg border border-border object-contain" />;
  if (mime.startsWith('video/')) return <video src={url} controls className="max-h-[420px] w-full rounded-lg" />;
  if (mime.startsWith('audio/')) return <audio src={url} controls className="w-full" />;
  return <iframe src={url} title="PDF" className="h-[480px] w-full rounded-lg border border-border" />;
}

export function DecryptedFile({ name, mime, blob }: { name: string; mime: string; blob: Blob }) {
  const t = useT();
  const [show, setShow] = useState(false);
  const canPreview = PREVIEWABLE.test(mime);
  return (
    <div className="space-y-2">
      <FileRow
        name={name}
        size={blob.size}
        mime={mime}
        extra={
          <div className="flex gap-1">
            {canPreview && <Button size="sm" variant="ghost" onClick={() => setShow(s => !s)} aria-label={t('Preview', 'پیش‌نمایش')}><Eye className="h-4 w-4" /></Button>}
            <Button size="sm" variant="ghost" onClick={() => downloadBlob(blob, safeFilename(name))} aria-label={t('Download', 'دانلود')}><Download className="h-4 w-4" /></Button>
          </div>
        }
      />
      {show && <FilePreview blob={blob} mime={mime} />}
    </div>
  );
}
