import { useNavigate } from '@tanstack/react-router';
import { Download, Link2, QrCode, Send, Share2, MessageCircle } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@project/components/ui/button';
import { copyText, downloadBlob } from '../lib/download';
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
    const file = new File([blob], filename, { type: 'application/octet-stream' });
    try {
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], title: filename });
      else if (text) await navigator.share({ text: msg });
      else toast.error(t('Your browser cannot share files directly. Download it instead.', 'مرورگر شما امکان اشتراک مستقیم فایل را ندارد. آن را دانلود کنید.'));
    } catch (e) {
      if ((e as Error).name !== 'AbortError') toast.error(t('Sharing failed', 'اشتراک‌گذاری ناموفق بود'));
    }
  };
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => downloadBlob(blob, filename)}><Download className="h-4 w-4" />{t('Download', 'دانلود')} .cvlt</Button>
        {text && <CopyButton text={text} label={t('Copy encrypted text', 'کپی متن رمزنگاری‌شده')} />}
        {canNativeShare && <Button variant="outline" onClick={shareFile}><Share2 className="h-4 w-4" />{t('Share', 'اشتراک')}</Button>}
        {text && text.length <= QR_MAX && (
          <Button variant="outline" onClick={() => { handoff({ qrPayload: text }); navigate({ to: '/qr' }); }}>
            <QrCode className="h-4 w-4" />{t('Show as QR', 'نمایش QR')}
          </Button>
        )}
      </div>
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
