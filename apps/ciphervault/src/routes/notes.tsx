import { createFileRoute } from '@tanstack/react-router';
import { Lock, NotebookPen, ShieldAlert } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@project/components/ui/button';
import { createVault, getVaultMeta, resetVault, unlockVault } from '../lib/notesVault';
import { errorMessage, useT } from '../lib/i18n';
import { safeErrorCode } from '../lib/crypto/primitives';
import { ConfirmDialog, Notice, PageHeader, Panel } from '../components/kit';
import { PasswordField } from '../components/PasswordField';
import { NotesApp } from '../components/notes/NotesApp';

export const Route = createFileRoute('/notes')({
  head: () => ({ meta: [{ title: 'Secure Notes - CipherVault' }] }),
  component: NotesPage,
});

function NotesPage() {
  const t = useT();
  const [key, setKey] = useState<CryptoKey | null>(null);
  const lock = useCallback(() => setKey(null), []);
  return (
    <>
      <PageHeader icon={NotebookPen} title={t('Secure Notes', 'یادداشت امن')} desc={t('A local, encrypted notebook. Notes are stored only as AES-256-GCM ciphertext in this browser. No cloud sync.', 'دفترچه‌ای محلی و رمزنگاری‌شده. یادداشت‌ها فقط به‌صورت متن رمزی AES-256-GCM در همین مرورگر ذخیره می‌شوند. بدون همگام‌سازی ابری.')} />
      {key ? <NotesApp vaultKey={key} onLock={lock} /> : <VaultGate onUnlock={setKey} />}
    </>
  );
}

function VaultGate({ onUnlock }: { onUnlock: (k: CryptoKey) => void }) {
  const t = useT();
  const [exists, setExists] = useState<boolean | null>(null);
  const [pw, setPw] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  useEffect(() => { getVaultMeta().then(m => setExists(!!m)); }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!exists) {
      if (pw.length < 10) return toast.error(t('Use at least 10 characters for the vault password.', 'رمز گاوصندوق باید حداقل ۱۰ نویسه باشد.'));
      if (pw !== confirm) return toast.error(t('Passwords do not match.', 'رمزها یکسان نیستند.'));
    }
    setBusy(true);
    try {
      const k = exists ? await unlockVault(pw) : await createVault(pw);
      setPw(''); setConfirm('');
      onUnlock(k);
    } catch (err) {
      toast.error(errorMessage(safeErrorCode(err) === 'AUTH_FAILED' ? 'AUTH_FAILED' : 'UNKNOWN', t));
    } finally { setBusy(false); }
  };

  if (exists === null) return null;
  return (
    <div className="mx-auto max-w-md">
      <Panel>
        <form onSubmit={submit} className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-primary/10 text-primary"><Lock className="h-5 w-5" /></div>
            <div>
              <div className="font-semibold">{exists ? t('Vault locked', 'گاوصندوق قفل است') : t('Create your notes vault', 'گاوصندوق یادداشت را بسازید')}</div>
              <div className="text-xs text-muted-foreground">{exists ? t('Enter your vault password to unlock.', 'برای باز کردن رمز گاوصندوق را وارد کنید.') : t('This password encrypts every note. It cannot be recovered.', 'این رمز همه یادداشت‌ها را رمزنگاری می‌کند و قابل بازیابی نیست.')}</div>
            </div>
          </div>
          <PasswordField label={t('Vault password', 'رمز گاوصندوق')} value={pw} onChange={setPw} showStrength={!exists} allowGenerate={!exists} autoFocus />
          {!exists && <PasswordField label={t('Confirm password', 'تکرار رمز')} value={confirm} onChange={setConfirm} />}
          <Button type="submit" className="w-full" disabled={busy || !pw}>{busy ? t('Deriving key...', 'در حال استخراج کلید...') : exists ? t('Unlock', 'باز کردن') : t('Create vault', 'ساخت گاوصندوق')}</Button>
          {exists && (
            <button type="button" onClick={() => setResetOpen(true)} className="flex w-full items-center justify-center gap-1.5 text-xs text-muted-foreground hover:text-destructive">
              <ShieldAlert className="h-3.5 w-3.5" />{t('Forgot password? Erase vault', 'رمز را فراموش کرده‌اید؟ پاک کردن گاوصندوق')}
            </button>
          )}
        </form>
      </Panel>
      {!exists && <div className="mt-4"><Notice tone="warn">{t('If you forget this password, your notes cannot be decrypted by anyone, including us. Export encrypted backups regularly.', 'اگر این رمز را فراموش کنید، هیچ‌کس (حتی ما) نمی‌تواند یادداشت‌ها را رمزگشایی کند. به‌طور منظم پشتیبان رمزنگاری‌شده بگیرید.')}</Notice></div>}
      <ConfirmDialog open={resetOpen} onOpenChange={setResetOpen} title={t('Erase the notes vault?', 'گاوصندوق یادداشت پاک شود؟')} desc={t('All encrypted notes in this browser will be permanently deleted. This cannot be undone.', 'همه یادداشت‌های رمزنگاری‌شده در این مرورگر برای همیشه حذف می‌شوند. این کار برگشت‌پذیر نیست.')} confirmLabel={t('Erase everything', 'پاک کردن همه')} onConfirm={async () => { await resetVault(); setExists(false); toast.success(t('Vault erased', 'گاوصندوق پاک شد')); }} />
    </div>
  );
}
