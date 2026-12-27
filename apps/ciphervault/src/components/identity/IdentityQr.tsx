import QRCode from 'qrcode';
import { Download } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '@project/components/ui/button';
import { useT } from '../../lib/i18n';

/** QR code of a public identity card (public data only). */
export function IdentityQr({ card, name }: { card: string; name: string }) {
  const t = useT();
  const [png, setPng] = useState('');
  useEffect(() => {
    QRCode.toDataURL(card, { errorCorrectionLevel: 'M', margin: 2, width: 560 }).then(setPng).catch(() => setPng(''));
  }, [card]);
  if (!png) return <div className="mx-auto aspect-square w-full max-w-[240px] animate-pulse rounded-2xl bg-muted" />;
  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative w-full max-w-[240px] rounded-2xl bg-white p-3 shadow-[0_0_0_1px_hsl(var(--primary)/0.25),0_20px_50px_-20px_hsl(var(--primary)/0.5)]">
        <img src={png} alt={t('Identity card QR code', 'کد QR کارت هویت')} className="w-full" />
      </div>
      <Button variant="outline" size="sm" onClick={() => { const a = document.createElement('a'); a.href = png; a.download = `${name || 'identity'}-card-qr.png`; a.click(); }}>
        <Download className="h-4 w-4" />PNG
      </Button>
    </div>
  );
}
