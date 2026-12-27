import jsQR from 'jsqr';
import { Camera, CameraOff, ImageUp } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@project/components/ui/button';
import { useT } from '../../lib/i18n';
import { Notice } from '../kit';

function decodeImageData(img: ImageData) {
  return jsQR(img.data, img.width, img.height, { inversionAttempts: 'attemptBoth' })?.data ?? null;
}

/** Scans QR codes locally with the camera or from an image file. Frames never leave the device. */
export function QrScanner({ onResult }: { onResult: (text: string) => void }) {
  const t = useT();
  const video = useRef<HTMLVideoElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [active, setActive] = useState(false);
  const stream = useRef<MediaStream | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const supported = typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia;

  const stop = () => {
    stream.current?.getTracks().forEach(tr => tr.stop());
    stream.current = null;
    setActive(false);
  };

  useEffect(() => stop, []);

  useEffect(() => {
    if (!active) return;
    let raf = 0;
    const tick = () => {
      const v = video.current, c = canvas.current;
      if (v && c && v.readyState >= 2) {
        c.width = v.videoWidth;
        c.height = v.videoHeight;
        const ctx = c.getContext('2d', { willReadFrequently: true })!;
        ctx.drawImage(v, 0, 0);
        const res = decodeImageData(ctx.getImageData(0, 0, c.width, c.height));
        if (res) { stop(); onResult(res); return; }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  const start = async () => {
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      stream.current = s;
      setActive(true);
      requestAnimationFrame(() => { if (video.current) { video.current.srcObject = s; video.current.play(); } });
    } catch {
      toast.error(t('Camera access was denied or is unavailable.', 'دسترسی به دوربین رد شد یا در دسترس نیست.'));
    }
  };

  const fromFile = async (f: File) => {
    const bmp = await createImageBitmap(f);
    const c = document.createElement('canvas');
    c.width = bmp.width;
    c.height = bmp.height;
    const ctx = c.getContext('2d')!;
    ctx.drawImage(bmp, 0, 0);
    const res = decodeImageData(ctx.getImageData(0, 0, c.width, c.height));
    if (res) onResult(res);
    else toast.error(t('No QR code found in that image.', 'هیچ کد QR در این تصویر یافت نشد.'));
  };

  return (
    <div className="space-y-4">
      <div className="relative mx-auto aspect-square w-full max-w-sm overflow-hidden rounded-2xl border border-border bg-muted/40">
        {active ? (
          <>
            <video ref={video} playsInline muted className="h-full w-full object-cover" />
            <div className="pointer-events-none absolute inset-8 rounded-2xl border-2 border-primary/70" />
          </>
        ) : (
          <div className="grid h-full place-items-center text-sm text-muted-foreground"><Camera className="h-10 w-10 opacity-40" /></div>
        )}
        <canvas ref={canvas} className="hidden" />
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        {supported && (active
          ? <Button variant="outline" onClick={stop}><CameraOff className="h-4 w-4" />{t('Stop camera', 'توقف دوربین')}</Button>
          : <Button onClick={start}><Camera className="h-4 w-4" />{t('Scan with camera', 'اسکن با دوربین')}</Button>)}
        <Button variant="outline" onClick={() => fileInput.current?.click()}><ImageUp className="h-4 w-4" />{t('Scan from image', 'اسکن از تصویر')}</Button>
        <input ref={fileInput} type="file" accept="image/*" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) fromFile(f); e.target.value = ''; }} />
      </div>
      <Notice>{t('Scanning happens on this device. A QR code only carries ciphertext; it does not create a secure connection between devices.', 'اسکن روی همین دستگاه انجام می‌شود. کد QR فقط متن رمزی را منتقل می‌کند و ارتباط امنی بین دستگاه‌ها ایجاد نمی‌کند.')}</Notice>
    </div>
  );
}
