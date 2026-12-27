import { DatabaseBackup, Download, LifeBuoy } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@project/components/ui/button';
import { Checkbox } from '@project/components/ui/checkbox';
import { formatId } from '../../lib/crypto/identity';
import { formatFingerprint } from '../../lib/crypto/primitives';
import { downloadBlob, stamp } from '../../lib/download';
import { useT } from '../../lib/i18n';
import { buildIdentityBackup, openIdentityBackup, restoreIdentity, type Identity, type IdContact } from '../../lib/identityStore';
import { logHistory } from '../../lib/store';
import { FileDrop, FileRow } from '../FileDrop';
import { Notice, Panel, ProgressBar, useTask } from '../kit';
import { PasswordField } from '../PasswordField';

function BackupCard({ me }: { me: Identity | null }) {
  const t = useT();
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [withContacts, setWithContacts] = useState(true);
  const task = useTask();
  const go = async () => {
    if (pw.length < 10) return toast.error(t('Use at least 10 characters.', 'دست‌کم ۱۰ نویسه استفاده کنید.'));
    if (pw !== pw2) return toast.error(t('Passwords do not match.', 'رمزها یکسان نیستند.'));
    const blob = await task.run(() => buildIdentityBackup(pw, withContacts));
    await logHistory({ op: 'export', feature: 'identity-backup', status: blob ? 'success' : 'failed' });
    if (blob) { downloadBlob(blob, `identity-backup-${stamp()}.cvlt`); setPw(''); setPw2(''); toast.success(t('Encrypted backup downloaded', 'پشتیبان رمزنگاری‌شده دانلود شد')); }
  };
  return (
    <Panel title={t('Encrypted identity backup', 'پشتیبان رمزنگاری‌شده هویت')}>
      {!me ? <Notice>{t('Create an identity first.', 'ابتدا یک هویت بسازید.')}</Notice> : (
        <div className="space-y-4">
          <PasswordField label={t('Backup password', 'رمز پشتیبان')} value={pw} onChange={setPw} showStrength allowGenerate />
          <PasswordField label={t('Repeat password', 'تکرار رمز')} value={pw2} onChange={setPw2} />
          <label className="flex items-center gap-2 text-sm"><Checkbox checked={withContacts} onCheckedChange={v => setWithContacts(v === true)} />{t('Include contacts', 'شامل مخاطبان')}</label>
          {task.busy ? <ProgressBar value={task.progress ?? 0} label={t('Encrypting backup...', 'در حال رمزنگاری پشتیبان...')} />
            : <Button onClick={go}><Download className="h-4 w-4" />{t('Download backup', 'دانلود پشتیبان')}</Button>}
          <p className="text-xs text-muted-foreground">{t('Contains your private key, encrypted with PBKDF2-SHA256 + AES-256-GCM. There is no recovery without this file and its password.', 'شامل کلید خصوصی شماست که با PBKDF2-SHA256 و AES-256-GCM رمزنگاری شده. بدون این فایل و رمزش بازیابی ممکن نیست.')}</p>
        </div>
      )}
    </Panel>
  );
}

function RestoreCard({ me, onRestored }: { me: Identity | null; onRestored: () => void }) {
  const t = useT();
  const [file, setFile] = useState<File | null>(null);
  const [pw, setPw] = useState('');
  const [preview, setPreview] = useState<{ identity: Identity; contacts: IdContact[] } | null>(null);
  const task = useTask();
  const open = async () => { const r = await task.run(() => openIdentityBackup(file!, pw)); if (r) setPreview(r); };
  const apply = async () => {
    if (!preview) return;
    const added = await restoreIdentity(preview.identity, preview.contacts);
    await logHistory({ op: 'import', feature: 'identity-backup', status: 'success' });
    toast.success(t(`Identity restored, ${added} contacts added`, `هویت بازیابی شد، ${added} مخاطب اضافه شد`));
    setFile(null); setPw(''); setPreview(null); onRestored();
  };
  const replacing = me && preview && me.uid !== preview.identity.uid;
  return (
    <Panel title={t('Recover identity', 'بازیابی هویت')}>
      <div className="space-y-4">
        {!file ? <FileDrop onFiles={fs => setFile(fs[0])} hint={t('Drop an identity-backup .cvlt file', 'فایل پشتیبان هویت .cvlt را رها کنید')} />
          : <FileRow name={file.name} size={file.size} onRemove={() => { setFile(null); setPreview(null); }} />}
        {file && !preview && (<>
          <PasswordField label={t('Backup password', 'رمز پشتیبان')} value={pw} onChange={setPw} />
          {task.busy ? <ProgressBar value={task.progress ?? 0} label={t('Verifying backup...', 'در حال تأیید پشتیبان...')} /> : <Button onClick={open} disabled={!pw}><LifeBuoy className="h-4 w-4" />{t('Open backup', 'باز کردن پشتیبان')}</Button>}
        </>)}
        {preview && (
          <div className="space-y-3">
            <div className="space-y-1 rounded-xl border border-border/60 bg-muted/40 p-3 text-xs">
              <div className="font-medium text-sm" dir="auto">{preview.identity.name}</div>
              <div className="mono-break" dir="ltr">{formatId(preview.identity.uid)}</div>
              <div className="font-mono text-primary" dir="ltr">{formatFingerprint(preview.identity.fp)}</div>
              <div className="text-muted-foreground">{preview.contacts.length} {t('contacts · key pair verified', 'مخاطب · جفت‌کلید تأیید شد')}</div>
            </div>
            {replacing && <Notice tone="warn">{t('This replaces the identity currently on this device. Back that one up first if you still need it.', 'این هویت فعلی این دستگاه را جایگزین می‌کند. اگر هنوز لازمش دارید، ابتدا پشتیبان بگیرید.')}</Notice>}
            <Button onClick={apply}><DatabaseBackup className="h-4 w-4" />{t('Restore', 'بازیابی')}</Button>
          </div>
        )}
      </div>
    </Panel>
  );
}

export function IdBackup({ me, onChange }: { me: Identity | null; onChange: () => void }) {
  return <div className="grid gap-6 lg:grid-cols-2"><BackupCard me={me} /><RestoreCard me={me} onRestored={onChange} /></div>;
}
