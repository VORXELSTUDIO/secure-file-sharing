import { Download, Fingerprint, Pencil, Sparkles, Trash2, UserRound } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@project/components/ui/button';
import { Input } from '@project/components/ui/input';
import { Label } from '@project/components/ui/label';
import { exportCard, formatId } from '../../lib/crypto/identity';
import { formatFingerprint } from '../../lib/crypto/primitives';
import { downloadText } from '../../lib/download';
import { useT } from '../../lib/i18n';
import { createIdentity, deleteIdentity, renameIdentity, type Identity } from '../../lib/identityStore';
import { logHistory } from '../../lib/store';
import { ConfirmDialog, CopyButton, Notice, Panel } from '../kit';
import { IdentityQr } from './IdentityQr';

export function CreateIdentity({ onCreated }: { onCreated: () => void }) {
  const t = useT();
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const create = async () => {
    setBusy(true);
    try {
      await createIdentity(name.trim() || t('My identity', 'هویت من'));
      await logHistory({ op: 'keygen', feature: 'identity', status: 'success' });
      toast.success(t('Identity created. Back it up from the Backup tab.', 'هویت ساخته شد. از زبانه پشتیبان، نسخه پشتیبان بگیرید.'));
      onCreated();
    } finally { setBusy(false); }
  };
  return (
    <Panel className="mx-auto max-w-xl text-center">
      <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-primary/30 to-cyan-400/20 text-primary"><Sparkles className="h-6 w-6" /></div>
      <h2 className="text-lg font-semibold">{t('Create your local identity', 'هویت محلی خود را بسازید')}</h2>
      <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">{t('Generates a random 128-bit numeric ID and an RSA-OAEP 3072 key pair in this browser. Nothing is registered anywhere.', 'یک شناسه عددی تصادفی ۱۲۸ بیتی و یک جفت‌کلید RSA-OAEP 3072 در همین مرورگر ساخته می‌شود. هیچ‌جا ثبت نمی‌شود.')}</p>
      <form className="mx-auto mt-5 flex max-w-sm gap-2" onSubmit={e => { e.preventDefault(); create(); }}>
        <Input value={name} onChange={e => setName(e.target.value)} placeholder={t('Display name', 'نام نمایشی')} dir="auto" className="min-w-0" />
        <Button type="submit" disabled={busy}>{busy ? t('Generating...', 'در حال ساخت...') : t('Create', 'ساخت')}</Button>
      </form>
    </Panel>
  );
}

function Field({ label, value, mono = true }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="min-w-0 space-y-1">
      <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">{label}</div>
      <div className="flex items-start gap-2">
        <div className={`min-w-0 flex-1 rounded-lg border border-border/60 bg-background/40 px-3 py-2 text-sm ${mono ? 'mono-break' : ''}`} dir="ltr">{value}</div>
        <CopyButton text={value.replace(/\s/g, mono ? '' : ' ')} size="icon" variant="ghost" />
      </div>
    </div>
  );
}

export function IdentityProfile({ me, onChange }: { me: Identity; onChange: () => void }) {
  const t = useT();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(me.name);
  const [confirm, setConfirm] = useState(false);
  const card = exportCard(me.uid, me.name, me.spki);
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
      <Panel>
        <div className="mb-5 flex flex-wrap items-center gap-3">
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-primary to-cyan-500 text-primary-foreground shadow-lg shadow-primary/30"><UserRound className="h-6 w-6" /></div>
          {editing ? (
            <form className="flex min-w-0 flex-1 gap-2" onSubmit={async e => { e.preventDefault(); await renameIdentity(name.trim() || me.name); setEditing(false); onChange(); }}>
              <Label htmlFor="id-name" className="sr-only">{t('Display name', 'نام نمایشی')}</Label>
              <Input id="id-name" value={name} onChange={e => setName(e.target.value)} dir="auto" autoFocus className="min-w-0" />
              <Button type="submit" size="sm">{t('Save', 'ذخیره')}</Button>
            </form>
          ) : (
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2"><span className="truncate text-lg font-semibold" dir="auto">{me.name}</span>
                <button className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground" onClick={() => setEditing(true)} aria-label={t('Rename', 'تغییر نام')}><Pencil className="h-3.5 w-3.5" /></button></div>
              <div className="text-xs text-muted-foreground">{t('Created', 'ساخته‌شده')} {new Date(me.created).toLocaleDateString()} · RSA-OAEP 3072 / SHA-256</div>
            </div>
          )}
        </div>
        <div className="space-y-4">
          <Field label={t('Numeric ID (128-bit)', 'شناسه عددی (۱۲۸ بیتی)')} value={formatId(me.uid)} />
          <Field label={t('Identity fingerprint', 'اثر انگشت هویت')} value={formatFingerprint(me.fp)} />
          <details className="group rounded-lg border border-border/60 bg-background/30 px-3 py-2">
            <summary className="cursor-pointer text-sm font-medium">{t('Public key (SPKI, base64)', 'کلید عمومی (SPKI، base64)')}</summary>
            <div className="mt-2 max-h-40 overflow-auto text-[11px] mono-break text-muted-foreground" dir="ltr">{me.spki}</div>
          </details>
          <div className="flex flex-wrap gap-2 pt-1">
            <CopyButton text={card} label={t('Copy identity card', 'کپی کارت هویت')} variant="default" />
            <Button variant="outline" size="sm" onClick={() => downloadText(card, `${me.name || 'identity'}.cvid.txt`)}><Download className="h-4 w-4" />{t('Export card', 'خروجی کارت')}</Button>
            <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive" onClick={() => setConfirm(true)}><Trash2 className="h-4 w-4" />{t('Delete identity', 'حذف هویت')}</Button>
          </div>
        </div>
      </Panel>
      <Panel title={t('Share by QR', 'اشتراک با QR')}>
        <IdentityQr card={card} name={me.name} />
        <div className="mt-4 flex items-start gap-2 text-xs text-muted-foreground"><Fingerprint className="mt-0.5 h-4 w-4 shrink-0 text-primary" />{t('The card holds only your name, ID and public key. Ask contacts to compare the fingerprint with you in person or on a call.', 'کارت فقط نام، شناسه و کلید عمومی شما را دارد. از مخاطبان بخواهید اثر انگشت را حضوری یا تلفنی با شما مقایسه کنند.')}</div>
      </Panel>
      <div className="lg:col-span-2"><Notice tone="warn">{t('Your private key exists only in this browser. Without an encrypted backup, clearing site data loses this identity and everything encrypted to it.', 'کلید خصوصی شما فقط در این مرورگر است. بدون پشتیبان رمزنگاری‌شده، پاک کردن داده‌های سایت این هویت و هر آنچه برایش رمزنگاری شده را از بین می‌برد.')}</Notice></div>
      <ConfirmDialog open={confirm} onOpenChange={setConfirm} title={t('Delete this identity?', 'این هویت حذف شود؟')}
        desc={t('Packages encrypted to this identity can no longer be opened on this device unless you restore a backup. Contacts are kept.', 'بسته‌های رمزنگاری‌شده برای این هویت دیگر در این دستگاه باز نمی‌شوند مگر پشتیبان را بازیابی کنید. مخاطبان حفظ می‌شوند.')}
        confirmLabel={t('Delete', 'حذف')} onConfirm={async () => { await deleteIdentity(); onChange(); }} />
    </div>
  );
}
