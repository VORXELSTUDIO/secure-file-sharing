import { RotateCcw, Users } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@project/components/ui/button';
import { Badge } from '@project/components/ui/badge';
import { formatId } from '../../lib/crypto/identity';
import { useT } from '../../lib/i18n';
import type { IdContact, Identity } from '../../lib/identityStore';
import { Notice, Panel } from '../kit';
import { PackageInput, type LoadedPackage } from '../PackageInput';
import { Unlocker, type Decrypted } from '../Unlocker';
import { ResultView } from '../ResultView';

type Party = { id: string; n?: string };

export function IdDecrypt({ me, contacts }: { me: Identity | null; contacts: IdContact[] }) {
  const t = useT();
  const [pkg, setPkg] = useState<LoadedPackage | null>(null);
  const [res, setRes] = useState<Decrypted | null>(null);
  const reset = () => { setPkg(null); setRes(null); };
  const nameOf = (p: Party) => (p.id === me?.uid ? t('You', 'شما') : contacts.find(c => c.id === p.id)?.name ?? p.n ?? t('Unknown', 'ناشناس'));
  const rcpt = (res?.meta.rcpt as Party[] | undefined) ?? [];
  const from = res?.meta.from as Party | undefined;
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {!pkg && <Panel title={t('Load a package addressed to you', 'بسته‌ای که برای شما ارسال شده را بارگذاری کنید')}><PackageInput onLoad={setPkg} /></Panel>}
      {pkg && !res && (
        <Panel title={t('Unlock with your identity', 'باز کردن با هویت شما')} actions={<Button size="sm" variant="ghost" onClick={reset}><RotateCcw className="h-4 w-4" /></Button>}>
          {pkg.header.kdf.t !== 'id' && <div className="mb-4"><Notice>{t('This is not an identity package; it is unlocked the usual way below.', 'این بسته هویتی نیست؛ در ادامه به روش معمول باز می‌شود.')}</Notice></div>}
          <Unlocker blob={pkg.blob} header={pkg.header} feature="identity" onResult={setRes} />
        </Panel>
      )}
      {res && (
        <Panel title={t('Decrypted and verified', 'رمزگشایی و تأیید شد')} actions={<Button size="sm" variant="outline" onClick={reset}><RotateCcw className="h-4 w-4" /></Button>}>
          {rcpt.length > 0 && (
            <div className="mb-5 space-y-2">
              <div className="flex items-center gap-2 text-sm font-medium"><Users className="h-4 w-4 text-primary" />{t('Encrypted for', 'رمزنگاری‌شده برای')}</div>
              <div className="flex flex-wrap gap-1.5">{rcpt.map(r => <Badge key={r.id} variant="secondary" className="gap-1" title={formatId(r.id)}>{nameOf(r)}</Badge>)}</div>
              {from && <p className="text-xs text-muted-foreground">{t('Claimed sender', 'فرستنده اعلام‌شده')}: <span dir="auto">{nameOf(from)}</span> · {t('RSA-OAEP provides confidentiality, not signatures, so the sender name is not proof of who sent it.', 'RSA-OAEP محرمانگی فراهم می‌کند، نه امضا؛ پس نام فرستنده اثبات هویت او نیست.')}</p>}
            </div>
          )}
          <ResultView result={res} onInner={() => {}} />
        </Panel>
      )}
    </div>
  );
}
