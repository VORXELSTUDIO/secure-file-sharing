import { useNavigate } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { ClipboardCopy, Download, FileLock2, GripVertical, Smartphone, Link2, QrCode, Send, Share2, MessageCircle } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@project/components/ui/button';
import { copyText, downloadBlob } from '../lib/download';
import { armor } from '../lib/crypto/package';
import { handoff } from '../lib/handoff';
import { useT } from '../lib/i18n';
import { CopyButton, Notice } from './kit';

export const QR_MAX = 2900;
export const LINK_MAX = 6000;

/** Sharing center for an encrypted result. `text` is the armored package when small enough to share as text. */
export function ShareActions({ blob, filename, text }: { blob: Blob; filename: string; text?: string }) {
  const t = useT();
  const navigate = useNavigate();
  const canNativeShare = typeof navigator !== 'undefined' && !!navigator.share;
  const msg = text ? `${t('Encrypted with CipherVault. Open it in CipherVault (Decrypt). You need the key or password, sent separately.', 'با CipherVault رمزنگاری شده است. در بخش رمزگشایی CipherVault باز کنید. کلید یا رمز را جداگانه دریافت کنید.')}\n\n${text}` : '';
  const shareFile = async () => {
    // Browsers only share files with allowed extensions/types (.cvlt and octet-stream are rejected),
    // so share the armored text as a .txt file, then fall back to plain text, then to copy/download.
    const candidates: ShareData[] = [];
    if (text) {
      const txt = new File([text], `${filename}.txt`, { type: 'text/plain' });
      if (navigator.canShare?.({ files: [txt] })) candidates.push({ files: [txt], title: filename });
      candidates.push({ text: msg });
    } else {
      const file = new File([blob], `${filename}.txt`, { type: 'text/plain' });
      if (navigator.canShare?.({ files: [file] })) candidates.push({ files: [file], title: filename });
    }
    for (const data of candidates) {
      try {
        await navigator.share(data);
        return;
      } catch (e) {
        if ((e as Error).name === 'AbortError') return; // user closed the share sheet
      }
    }
    if (text) await copyText(msg, t('Sharing is not available here, so the encrypted text was copied instead.', 'اشتراک‌گذاری در اینجا در دسترس نیست؛ متن رمزنگاری‌شده کپی شد.'));
    else {
      downloadBlob(blob, filename);
      toast.info(t('Sharing is not available here, so the file was downloaded instead.', 'اشتراک‌گذاری در اینجا در دسترس نیست؛ فایل دانلود شد.'));
    }
  };
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => downloadBlob(blob, filename)}><Download className="h-4 w-4" />{t('Download', 'دانلود')} .cvlt</Button>
        <CopyFileButton blob={blob} />
        {text && <CopyButton text={text} label={t('Copy encrypted text', 'کپی متن رمزنگاری‌شده')} />}
        {canNativeShare && <Button variant="outline" onClick={shareFile}><Share2 className="h-4 w-4" />{t('Share', 'اشتراک')}</Button>}
        {text && text.length <= QR_MAX && (
          <Button variant="outline" onClick={() => { handoff({ qrPayload: text }); navigate({ to: '/qr' }); }}>
            <QrCode className="h-4 w-4" />{t('Show as QR', 'نمایش QR')}
          </Button>
        )}
      </div>
      <DragOut blob={blob} filename={filename} />
      <MobileSend blob={blob} filename={filename} />
      {text && (
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" asChild>
            <a href={`https://wa.me/?text=${encodeURIComponent(msg)}`} target="_blank" rel="noopener noreferrer"><MessageCircle className="h-4 w-4" />WhatsApp</a>
          </Button>
          <Button variant="secondary" size="sm" asChild>
            <a href={`https://t.me/share/url?url=${encodeURIComponent(' ')}&text=${encodeURIComponent(msg)}`} target="_blank" rel="noopener noreferrer"><Send className="h-4 w-4" />Telegram</a>
          </Button>
          {text.length <= LINK_MAX && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => copyText(`${window.location.origin}/decrypt#p=${text}`, t('Link copied', 'پیوند کپی شد'))}
            >
              <Link2 className="h-4 w-4" />{t('Copy decrypt link', 'کپی پیوند رمزگشایی')}
            </Button>
          )}
        </div>
      )}
      <Notice>
        {t(
          'The recipient needs the password or key, which you should send through a different channel. Decrypt links keep the ciphertext after "#", which browsers do not send to the server. No plaintext or password is ever placed in a link.',
          'گیرنده به رمز یا کلید نیاز دارد که باید از کانالی دیگر ارسال کنید. در پیوند رمزگشایی، متن رمزی پس از «#» قرار می‌گیرد که مرورگر آن را به سرور نمی‌فرستد. هیچ متن ساده یا رمزی در پیوند قرار نمی‌گیرد.',
        )}
      </Notice>
    </div>
  );
}

/**
 * Desktop only: browsers cannot put a real file on the system clipboard (only text/images),
 * so instead the .cvlt file can be dragged straight into a chat app, email or folder.
 * Chrome/Edge use the DownloadURL drag type; other browsers fall back to the copy/download buttons.
 */
function DragOut({ blob, filename }: { blob: Blob; filename: string }) {
  const t = useT();
  const [url, setUrl] = useState('');
  useEffect(() => {
    const u = URL.createObjectURL(new File([blob], filename, { type: 'application/octet-stream' }));
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [blob, filename]);
  if (!url) return null;
  return (
    <a
      href={url}
      download={filename}
      draggable
      onDragStart={e => {
        e.dataTransfer.effectAllowed = 'copy';
        e.dataTransfer.setData('DownloadURL', `application/octet-stream:${filename}:${url}`);
        e.dataTransfer.setData('text/uri-list', url);
      }}
      className="hidden cursor-grab items-center gap-3 rounded-xl border border-dashed border-primary/40 bg-primary/5 px-4 py-3 text-sm transition-colors hover:bg-primary/10 active:cursor-grabbing md:flex"
    >
      <GripVertical className="h-4 w-4 shrink-0 text-primary" />
      <FileLock2 className="h-5 w-5 shrink-0 text-primary" />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium" dir="ltr">{filename}</span>
        <span className="block text-xs text-muted-foreground">{t('Drag this file into Telegram, WhatsApp, email or a folder (Chrome / Edge on PC).', 'این فایل را با ماوس به تلگرام، واتس‌اپ، ایمیل یا یک پوشه بکشید (کروم / اج روی کامپیوتر).')}</span>
      </span>
    </a>
  );
}

/**
 * Mobile only: the OS share sheet is the phone's way to hand a file to another app.
 * Phones reject the .cvlt extension, so the same package is shared as "<name>.cvlt.txt"
 * (identical bytes; Decrypt opens it the same way).
 */
function MobileSend({ blob, filename }: { blob: Blob; filename: string }) {
  const t = useT();
  const file = new File([blob], `${filename}.txt`, { type: 'text/plain' });
  const canShare = typeof navigator !== 'undefined' && !!navigator.canShare?.({ files: [file] });
  const send = async () => {
    try {
      await navigator.share({ files: [file], title: filename });
    } catch (e) {
      if ((e as Error).name === 'AbortError') return;
      downloadBlob(blob, filename);
      toast.info(t('This phone blocked file sharing, so the file was saved instead.', 'این گوشی اشتراک فایل را مسدود کرد؛ فایل ذخیره شد.'));
    }
  };
  if (!canShare) return null;
  return (
    <button type="button" onClick={send} className="flex w-full items-center gap-3 rounded-xl border border-primary/40 bg-primary/10 px-4 py-3 text-start text-sm transition-colors active:bg-primary/20 md:hidden">
      <Smartphone className="h-5 w-5 shrink-0 text-primary" />
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{t('Send file to an app', 'ارسال فایل به یک برنامه')}</span>
        <span className="block text-xs text-muted-foreground">{t('Opens your phone\u2019s share menu: pick Telegram, WhatsApp, email or Files.', 'منوی اشتراک گوشی باز می‌شود: تلگرام، واتس‌اپ، ایمیل یا Files را انتخاب کنید.')}</span>
      </span>
    </button>
  );
}

/**
 * Browsers can only place text or images on the clipboard, never an arbitrary file.
 * So the .cvlt package is copied in its exact text form (CVLT1...): the same bytes, losslessly encoded.
 * Pasting it in a messenger sends it; the recipient pastes it into Decrypt.
 */
const COPY_MAX = 2 * 1024 * 1024;
function CopyFileButton({ blob }: { blob: Blob }) {
  const t = useT();
  const [busy, setBusy] = useState(false);
  if (blob.size > COPY_MAX) return null;
  return (
    <Button variant="outline" disabled={busy} onClick={async () => {
      setBusy(true);
      try {
        await copyText(await armor(blob), t('.cvlt file copied. Paste it into the chat; the recipient pastes it into Decrypt.', 'فایل cvlt کپی شد. در چت پیست کنید؛ گیرنده آن را در بخش رمزگشایی پیست می‌کند.'));
      } finally { setBusy(false); }
    }}>
      <ClipboardCopy className="h-4 w-4" />{t('Copy .cvlt file', 'کپی کردن فایل cvlt')}
    </Button>
  );
}
