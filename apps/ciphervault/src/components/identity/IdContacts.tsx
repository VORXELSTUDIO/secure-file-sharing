import { BadgeCheck, Copy, Search, ShieldAlert, ShieldCheck, Trash2, UserRound, Users } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@project/components/ui/button';
import { Input } from '@project/components/ui/input';
import { Badge } from '@project/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@project/components/ui/dialog';
import { exportCard, formatId } from '../../lib/crypto/identity';
import { formatFingerprint } from '../../lib/crypto/primitives';
import { copyText } from '../../lib/download';
import { useT } from '../../lib/i18n';
import { deleteIdContact, updateIdContact, type IdContact } from '../../lib/identityStore';
import { ConfirmDialog, EmptyState, Panel } from '../kit';
import { AddContact } from './AddContact';

function VerifyDialog({ c, onClose, onDone }: { c: IdContact; onClose: () => void; onDone: () => void }) {
  const t = useT();
  const set = async (verified: boolean) => { await updateIdContact({ ...c, verified }); onDone(); onClose(); };
  return (
    <Dialog open onOpenChange={o => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t('Verify fingerprint', 'تأیید اثر انگشت')}</DialogTitle>
          <DialogDescription>{t('Read these groups aloud with the contact (in person or on a call). They must see exactly the same on their Identity profile.', 'این گروه‌ها را با مخاطب (حضوری یا تلفنی) بلند بخوانید. او باید دقیقاً همین را در پروفایل هویت خود ببیند.')}</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-4 gap-2" dir="ltr">
          {formatFingerprint(c.fp).split(' ').map((g, i) => (
            <div key={i} className="rounded-lg border border-primary/25 bg-primary/5 py-2 text-center font-mono text-sm font-semibold tracking-wider">{g}</div>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => set(true)}><BadgeCheck className="h-4 w-4" />{t('They match', 'مطابقت دارند')}</Button>
          <Button variant="outline" onClick={() => set(false)}><ShieldAlert className="h-4 w-4" />{t('Mark unverified', 'علامت تأییدنشده')}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function IdContacts({ contacts, onChange }: { contacts: IdContact[]; onChange: () => void }) {
  const t = useT();
  const [q, setQ] = useState('');
  const [verify, setVerify] = useState<IdContact | null>(null);
  const [del, setDel] = useState<IdContact | null>(null);
  const shown = contacts.filter(c => !q || c.name.toLowerCase().includes(q.toLowerCase()) || c.id.includes(q.replace(/\s/g, '')));
  return (
    <Panel title={t('Identity contacts', 'مخاطبان هویتی')} actions={<AddContact onAdded={onChange} />}>
      {contacts.length > 0 && (
        <div className="relative mb-4"><Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={e => setQ(e.target.value)} placeholder={t('Search by name or ID', 'جستجو با نام یا شناسه')} className="ps-9" dir="auto" /></div>
      )}
      {!contacts.length && <EmptyState icon={Users} title={t('No contacts yet', 'هنوز مخاطبی ندارید')} desc={t('Exchange identity cards with people you work with, then encrypt for them without sharing passwords.', 'کارت هویت را با همکاران مبادله کنید، سپس بدون اشتراک رمز برایشان رمزنگاری کنید.')} />}
      <div className="grid gap-3 md:grid-cols-2">
        {shown.map(c => (
          <div key={c.id} className="group rounded-xl border border-border/60 bg-background/40 p-4 transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/5">
            <div className="flex items-start gap-3">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><UserRound className="h-5 w-5" /></div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2"><span className="truncate font-medium" dir="auto">{c.name}</span>
                  {c.verified ? <Badge className="h-5 gap-1 bg-emerald-500/15 text-emerald-600 hover:bg-emerald-500/15 dark:text-emerald-400"><ShieldCheck className="h-3 w-3" />{t('Verified', 'تأییدشده')}</Badge>
                    : <Badge variant="outline" className="h-5 gap-1 text-amber-600 dark:text-amber-400"><ShieldAlert className="h-3 w-3" />{t('Unverified', 'تأییدنشده')}</Badge>}</div>
                <div className="mt-1 truncate font-mono text-[11px] text-muted-foreground" dir="ltr">ID {formatId(c.id)}</div>
                <div className="truncate font-mono text-[11px] text-muted-foreground" dir="ltr">FP {formatFingerprint(c.fp)}</div>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              <Button size="sm" variant="secondary" onClick={() => setVerify(c)}><BadgeCheck className="h-4 w-4" />{t('Verify', 'تأیید')}</Button>
              <Button size="sm" variant="ghost" onClick={() => copyText(exportCard(c.id, c.name, c.spki), t('Card copied', 'کارت کپی شد'))}><Copy className="h-4 w-4" />{t('Card', 'کارت')}</Button>
              <Button size="sm" variant="ghost" className="ms-auto text-destructive hover:text-destructive" onClick={() => setDel(c)} aria-label={t('Delete', 'حذف')}><Trash2 className="h-4 w-4" /></Button>
            </div>
          </div>
        ))}
      </div>
      {verify && <VerifyDialog c={verify} onClose={() => setVerify(null)} onDone={onChange} />}
      <ConfirmDialog open={!!del} onOpenChange={o => !o && setDel(null)} title={t('Remove contact?', 'مخاطب حذف شود؟')}
        desc={t('You will not be able to encrypt for them until you import their card again.', 'تا وارد کردن دوباره کارت، نمی‌توانید برایش رمزنگاری کنید.')}
        confirmLabel={t('Remove', 'حذف')} onConfirm={async () => { if (del) await deleteIdContact(del.id); setDel(null); onChange(); }} />
    </Panel>
  );
}
