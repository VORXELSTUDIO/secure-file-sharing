import { UserPlus } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@project/components/ui/button';
import { Input } from '@project/components/ui/input';
import { Label } from '@project/components/ui/label';
import { Textarea } from '@project/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@project/components/ui/dialog';
import { formatFingerprint, safeErrorCode } from '../../lib/crypto/primitives';
import { addContact, logHistory, parsePublicKey } from '../../lib/store';
import { errorMessage, useT } from '../../lib/i18n';
import { Notice } from '../kit';

export function ImportContact({ onAdded }: { onAdded: () => void }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [label, setLabel] = useState('');
  const [parsed, setParsed] = useState<{ label: string; spki: string; fp: string } | null>(null);

  const check = async (s: string) => {
    setText(s);
    setParsed(null);
    if (!s.trim()) return;
    try {
      const p = await parsePublicKey(s);
      setParsed(p);
      setLabel(l => l || p.label);
    } catch { /* shown as invalid below */ }
  };

  const save = async () => {
    if (!parsed) return;
    try {
      await addContact(label.trim() || parsed.label, parsed.spki, parsed.fp);
      await logHistory({ op: 'import', feature: 'public-key', name: label, status: 'success' });
      toast.success(t('Recipient added', 'گیرنده اضافه شد'));
      setOpen(false); setText(''); setLabel(''); setParsed(null);
      onAdded();
    } catch (e) { toast.error(errorMessage(safeErrorCode(e), t)); }
  };

  return (
    <>
      <Button size="sm" variant="outline" onClick={() => setOpen(true)}><UserPlus className="h-4 w-4" />{t('Import public key', 'ورود کلید عمومی')}</Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('Import trusted public key', 'ورود کلید عمومی مورد اعتماد')}</DialogTitle>
            <DialogDescription>{t('Paste the CVPUB1... text or load a .cvpub.txt file.', 'متن CVPUB1... را جای‌گذاری کنید یا فایل .cvpub.txt را بارگذاری کنید.')}</DialogDescription>
          </DialogHeader>
          <Textarea value={text} onChange={e => check(e.target.value)} rows={4} className="font-mono text-xs" dir="ltr" placeholder="CVPUB1...." />
          <Input type="file" accept=".txt,text/plain" onChange={async e => { const f = e.target.files?.[0]; if (f) check(await f.text()); }} />
          {text && !parsed && <p className="text-xs text-destructive">{errorMessage('BAD_PUBLIC_KEY', t)}</p>}
          {parsed && (
            <>
              <div className="space-y-1.5"><Label htmlFor="ct-label">{t('Name', 'نام')}</Label><Input id="ct-label" value={label} onChange={e => setLabel(e.target.value)} dir="auto" /></div>
              <Notice>{t('Fingerprint', 'اثرانگشت')}: <span className="font-mono">{formatFingerprint(parsed.fp)}</span><br />{t('Confirm this with the owner by phone or in person before trusting it.', 'پیش از اعتماد، آن را با مالک از طریق تلفن یا حضوری تأیید کنید.')}</Notice>
              <Button onClick={save}>{t('Add recipient', 'افزودن گیرنده')}</Button>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
