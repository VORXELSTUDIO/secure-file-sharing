import { createFileRoute } from '@tanstack/react-router';
import { RotateCcw, Unlock } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@project/components/ui/button';
import { errorMessage, useT } from '../lib/i18n';
import { safeErrorCode } from '../lib/crypto/primitives';
import { take } from '../lib/handoff';
import { PageHeader, Panel } from '../components/kit';
import { PackageInput, loadPackage, type LoadedPackage } from '../components/PackageInput';
import { Unlocker, type Decrypted } from '../components/Unlocker';
import { ResultView } from '../components/ResultView';

export const Route = createFileRoute('/decrypt')({
  head: () => ({ meta: [{ title: 'Decrypt - CipherVault' }] }),
  component: DecryptPage,
});

function DecryptPage() {
  const t = useT();
  const [pkg, setPkg] = useState<LoadedPackage | null>(null);
  const [result, setResult] = useState<Decrypted | null>(null);
  const [layer, setLayer] = useState(0);

  useEffect(() => {
    const hash = window.location.hash;
    const fromQr = take('qrPayload');
    const payload = hash.startsWith('#p=') ? decodeURIComponent(hash.slice(3)) : fromQr;
    if (!payload) return;
    // Drop the ciphertext from the address bar once loaded.
    if (hash) history.replaceState(null, '', window.location.pathname);
    loadPackage(payload, 'link').then(setPkg).catch(e => toast.error(errorMessage(safeErrorCode(e), t)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const reset = () => { setPkg(null); setResult(null); setLayer(0); };

  return (
    <>
      <PageHeader
        icon={Unlock}
        title={t('Decrypt', 'رمزگشایی')}
        desc={t('Open any CipherVault package: text, files, capsules, multi-recipient and Dual Lock. Integrity is verified before anything is shown.', 'هر بسته CipherVault را باز کنید: متن، فایل، کپسول، چند گیرنده و قفل دوگانه. یکپارچگی پیش از نمایش بررسی می‌شود.')}
        actions={pkg && <Button variant="outline" onClick={reset}><RotateCcw className="h-4 w-4" />{t('Start over', 'شروع دوباره')}</Button>}
      />
      <div className="mx-auto max-w-3xl space-y-6">
        {!pkg && <Panel title={t('Encrypted package', 'بسته رمزنگاری‌شده')}><PackageInput onLoad={p => { setPkg(p); setResult(null); }} /></Panel>}
        {pkg && !result && (
          <Panel title={layer ? t('Unlock layer 1 (inner)', 'باز کردن لایه ۱ (درونی)') : t('Unlock package', 'باز کردن بسته')}>
            <Unlocker key={layer + pkg.source} blob={pkg.blob} header={pkg.header} feature={layer ? 'dual-lock' : 'decrypt'} onResult={setResult} />
          </Panel>
        )}
        {result && (
          <Panel title={t('Decrypted and verified', 'رمزگشایی و تأیید شد')}>
            <ResultView
              result={result}
              onInner={async blob => {
                try {
                  const inner = await loadPackage(blob, 'inner');
                  setPkg(inner); setResult(null); setLayer(1);
                } catch (e) { toast.error(errorMessage(safeErrorCode(e), t)); }
              }}
            />
          </Panel>
        )}
      </div>
    </>
  );
}
