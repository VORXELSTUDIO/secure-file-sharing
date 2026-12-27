import { ClipboardPaste } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@project/components/ui/button';
import { Textarea } from '@project/components/ui/textarea';
import { dearmor, parseHeader, type Header } from '../lib/crypto/package';
import { errorMessage, useT } from '../lib/i18n';
import { safeErrorCode } from '../lib/crypto/primitives';
import { FileDrop } from './FileDrop';

export type LoadedPackage = { blob: Blob; header: Header; source: string };

export async function loadPackage(input: Blob | string, source: string): Promise<LoadedPackage> {
  const blob = typeof input === 'string' ? dearmor(input) : input;
  const { header } = await parseHeader(blob);
  return { blob, header, source };
}

/** Paste armored text or drop a .cvlt file. */
export function PackageInput({ onLoad, accept }: { onLoad: (p: LoadedPackage) => void; accept?: Header['k'][] }) {
  const t = useT();
  const [text, setText] = useState('');
  const load = async (input: Blob | string, source: string) => {
    try {
      const p = await loadPackage(input, source);
      if (accept && !accept.includes(p.header.k)) return toast.error(t('This package type does not belong here.', 'این نوع بسته متعلق به این بخش نیست.'));
      onLoad(p);
    } catch (e) {
      toast.error(errorMessage(safeErrorCode(e), t));
    }
  };
  return (
    <div className="space-y-4">
      <FileDrop onFiles={fs => load(fs[0], fs[0].name)} hint={t('Drop a .cvlt encrypted package', 'یک بسته رمزنگاری‌شده .cvlt رها کنید')} />
      <div className="flex items-center gap-3 text-xs text-muted-foreground"><div className="h-px flex-1 bg-border" />{t('or paste encrypted text', 'یا متن رمزنگاری‌شده را جای‌گذاری کنید')}<div className="h-px flex-1 bg-border" /></div>
      <Textarea value={text} onChange={e => setText(e.target.value)} rows={4} dir="ltr" className="font-mono text-xs" placeholder="CVLT1...." />
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => load(text, 'text')} disabled={!text.trim()}>{t('Load package', 'بارگذاری بسته')}</Button>
        <Button variant="outline" onClick={async () => { try { const c = await navigator.clipboard.readText(); setText(c); } catch { toast.error(t('Clipboard unavailable', 'کلیپ‌بورد در دسترس نیست')); } }}>
          <ClipboardPaste className="h-4 w-4" />{t('Paste', 'جای‌گذاری')}
        </Button>
      </div>
    </div>
  );
}
