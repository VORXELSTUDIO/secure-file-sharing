import { ScanLine, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@project/components/ui/button';
import { Input } from '@project/components/ui/input';
import { Label } from '@project/components/ui/label';
import { Textarea } from '@project/components/ui/textarea';
import { Checkbox } from '@project/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@project/components/ui/dialog';
import { formatId, type CardData } from '../../lib/crypto/identity';
import { formatFingerprint, safeErrorCode } from '../../lib/crypto/primitives';
import { errorMessage, useT } from '../../lib/i18n';
import { addIdContact, parseCard } from '../../lib/identityStore';
import { FileDrop } from '../FileDrop';
import { QrScanner } from '../qr/QrScanner';

export function AddContact({ onAdded }: { onAdded: () => void }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [raw, setRaw] = useState('');
  const [scan, setScan] = useState(false);
  const [card, setCard] = useState<CardData | null>(null);
  const [expected, setExpected] = useState('');
  const [name, setName] = useState('');
  const [verified, setVerified] = useState(false);
  const fail = (e: unknown) => toast.error(errorMessage(safeErrorCode(e), t));
  const read = (s: string) => parseCard(s).then(c => { setCard(c); setName(c.name); setScan(false); }).catch(fail);
  const reset = () => { setRaw(''); setCard(null); setExpected(''); setName(''); setVerified(false); setScan(false); };
  const save = async () => {
    if (!card) return;
    try {
      await addIdContact(card, { expectedId: expected.trim() || undefined, name, verified });
      toast.success(t('Contact saved', 'مخاطب ذخیره شد'));
      setOpen(false); reset(); onAdded();
    } catch (e) { fail(e); }
  };
  return (
    <>
      <Button size="sm" onClick={() => setOpen(true)}><UserPlus className="h-4 w-4" />{t('Add contact', 'افزودن مخاطب')}</Button>
      <Dialog open={open} onOpenChange={o => { setOpen(o); if (!o) reset(); }}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{t('Add an identity contact', 'افزودن مخاطب هویتی')}</DialogTitle>
            <DialogDescription>{t('Paste, upload or scan their public identity card (CVID1...).', 'کارت هویت عمومی او (CVID1...) را جای‌گذاری، بارگذاری یا اسکن کنید.')}</DialogDescription>
          </DialogHeader>
          {!card ? (
            <div className="space-y-3">
              {scan ? <QrScanner onResult={read} /> : (
                <>
                  <Textarea value={raw} onChange={e => setRaw(e.target.value)} rows={4} dir="ltr" className="font-mono text-xs" placeholder="CVID1...." />
                  <FileDrop compact onFiles={async fs => read(await fs[0].text())} hint={t('or drop a .cvid.txt card', 'یا یک کارت .cvid.txt رها کنید')} />
                </>
              )}
              <div className="flex flex-wrap gap-2">
                {!scan && <Button onClick={() => read(raw)} disabled={!raw.trim()}>{t('Read card', 'خواندن کارت')}</Button>}
                <Button variant="outline" onClick={() => setScan(s => !s)}><ScanLine className="h-4 w-4" />{scan ? t('Paste instead', 'جای‌گذاری') : t('Scan QR', 'اسکن QR')}</Button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="space-y-2 rounded-xl border border-border/60 bg-muted/40 p-3 text-xs">
                <div><span className="text-muted-foreground">{t('ID', 'شناسه')}: </span><span className="mono-break" dir="ltr">{formatId(card.id)}</span></div>
                <div><span className="text-muted-foreground">{t('Fingerprint', 'اثر انگشت')}: </span><span className="font-mono font-semibold text-primary" dir="ltr">{formatFingerprint(card.fp)}</span></div>
              </div>
              <div className="space-y-1.5"><Label htmlFor="c-name">{t('Name', 'نام')}</Label><Input id="c-name" value={name} onChange={e => setName(e.target.value)} dir="auto" /></div>
              <div className="space-y-1.5">
                <Label htmlFor="c-exp">{t('Expected numeric ID (optional)', 'شناسه عددی مورد انتظار (اختیاری)')}</Label>
                <Input id="c-exp" value={expected} onChange={e => setExpected(e.target.value)} dir="ltr" inputMode="numeric" className="font-mono text-xs" placeholder={t('ID they told you separately', 'شناسه‌ای که جداگانه به شما گفته')} />
                <p className="text-xs text-muted-foreground">{t('If they sent you their ID over another channel, enter it: the card is rejected if it does not match.', 'اگر شناسه را از کانال دیگری فرستاده، وارد کنید: در صورت عدم تطابق کارت رد می‌شود.')}</p>
              </div>
              <label className="flex items-start gap-2 text-sm"><Checkbox checked={verified} onCheckedChange={v => setVerified(v === true)} className="mt-0.5" />{t('I compared this fingerprint with the contact in person or on a call', 'این اثر انگشت را حضوری یا تلفنی با مخاطب مقایسه کردم')}</label>
              <div className="flex gap-2"><Button onClick={save}>{t('Save contact', 'ذخیره مخاطب')}</Button><Button variant="ghost" onClick={() => setCard(null)}>{t('Back', 'بازگشت')}</Button></div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
