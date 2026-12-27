import { ArchiveRestore, DatabaseBackup, Download } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@project/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@project/components/ui/dialog';
import { buildKeyBackup, restoreKeyBackup } from '../../lib/keyBackup';
import { downloadBlob, safeFilename, stamp } from '../../lib/download';
import { logHistory, type Contact, type KeyRecord, type PairKey } from '../../lib/store';
import { useT } from '../../lib/i18n';
import { Notice, Panel, useTask } from '../kit';
import { PasswordField } from '../PasswordField';
import { PackageInput, type LoadedPackage } from '../PackageInput';
import { Unlocker } from '../Unlocker';

function BackupForm({ keys, contacts, filename, onDone }: { keys: KeyRecord[]; contacts: Contact[]; filename: string; onDone?: () => void }) {
  const t = useT();
  const [pw, setPw] = useState('');
  const [confirm, setConfirm] = useState('');
  const task = useTask();
  const run = async () => {
    if (pw.length < 10) return toast.error(t('Use at least 10 characters for backup passwords.', 'رمز پشتیبان باید حداقل ۱۰ نویسه باشد.'));
    if (pw !== confirm) return toast.error(t('Passwords do not match.', 'رمزها یکسان نیستند.'));
    const blob = await task.run(() => buildKeyBackup(keys, contacts, pw));
    await logHistory({ op: 'export', feature: 'key-backup', status: blob ? 'success' : 'failed' });
    if (blob) { downloadBlob(blob, filename); setPw(''); setConfirm(''); toast.success(t('Encrypted backup downloaded', 'پشتیبان رمزنگاری‌شده دانلود شد')); onDone?.(); }
  };
  return (
    <div className="space-y-3">
      <PasswordField label={t('Backup password', 'رمز پشتیبان')} value={pw} onChange={setPw} showStrength allowGenerate />
      <PasswordField label={t('Confirm password', 'تکرار رمز')} value={confirm} onChange={setConfirm} />
      <Button onClick={run} disabled={task.busy}><Download className="h-4 w-4" />{task.busy ? t('Encrypting...', 'در حال رمزنگاری...') : t('Download encrypted backup', 'دانلود پشتیبان رمزنگاری‌شده')}</Button>
    </div>
  );
}

export function PrivateBackupDialog({ pair, onClose }: { pair: PairKey; onClose: () => void }) {
  const t = useT();
  return (
    <Dialog open onOpenChange={o => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('Back up private key', 'پشتیبان کلید خصوصی')}: {pair.label}</DialogTitle>
          <DialogDescription>{t('The private key is exported inside a password-encrypted .cvlt file.', 'کلید خصوصی درون یک فایل .cvlt رمزنگاری‌شده با رمز عبور صادر می‌شود.')}</DialogDescription>
        </DialogHeader>
        <BackupForm keys={[pair]} contacts={[]} filename={`${safeFilename(pair.label)}-private-key-${stamp()}.cvlt`} onDone={onClose} />
      </DialogContent>
    </Dialog>
  );
}

export function BackupPanel({ keys, contacts, onRestored }: { keys: KeyRecord[]; contacts: Contact[]; onRestored: () => void }) {
  const t = useT();
  const [mode, setMode] = useState<'backup' | 'restore'>('backup');
  const [pkg, setPkg] = useState<LoadedPackage | null>(null);
  return (
    <Panel title={t('Backup & restore', 'پشتیبان و بازیابی')}>
      <div className="mb-4 flex gap-2">
        <Button size="sm" variant={mode === 'backup' ? 'default' : 'outline'} onClick={() => setMode('backup')}><DatabaseBackup className="h-4 w-4" />{t('Backup all', 'پشتیبان همه')}</Button>
        <Button size="sm" variant={mode === 'restore' ? 'default' : 'outline'} onClick={() => { setMode('restore'); setPkg(null); }}><ArchiveRestore className="h-4 w-4" />{t('Restore', 'بازیابی')}</Button>
      </div>
      {mode === 'backup' ? (
        keys.length + contacts.length === 0 ? <p className="text-sm text-muted-foreground">{t('Nothing to back up yet.', 'هنوز چیزی برای پشتیبان‌گیری نیست.')}</p> : (
          <div className="space-y-3">
            <p className="text-xs text-muted-foreground">{t(`${keys.length} keys and ${contacts.length} recipients, including private keys.`, `${keys.length} کلید و ${contacts.length} گیرنده، شامل کلیدهای خصوصی.`)}</p>
            <BackupForm keys={keys} contacts={contacts} filename={`ciphervault-keys-${stamp()}.cvlt`} />
          </div>
        )
      ) : !pkg ? <PackageInput accept={['keybackup']} onLoad={setPkg} /> : (
        <Unlocker blob={pkg.blob} header={pkg.header} feature="key-restore" onResult={async r => {
          try {
            const n = await restoreKeyBackup(r.data);
            await logHistory({ op: 'import', feature: 'key-backup', status: 'success' });
            toast.success(t(`Restored ${n} item(s)`, `${n} مورد بازیابی شد`));
            setPkg(null); onRestored();
          } catch { toast.error(t('The backup is malformed.', 'فایل پشتیبان نامعتبر است.')); }
        }} />
      )}
      <div className="mt-4"><Notice tone="warn">{t('Use a strong, unique backup password. Anyone with the backup and its password can decrypt everything addressed to your keys.', 'از رمز پشتیبان قوی و یکتا استفاده کنید. هر کس پشتیبان و رمز آن را داشته باشد می‌تواند همه چیز را رمزگشایی کند.')}</Notice></div>
    </Panel>
  );
}
