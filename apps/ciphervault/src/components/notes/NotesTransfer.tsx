import { Download } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@project/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@project/components/ui/dialog';
import { encryptPackage } from '../../lib/crypto/package';
import { downloadBlob, stamp } from '../../lib/download';
import { saveNote, type Note, type NoteData } from '../../lib/notesVault';
import { currentIterations } from '../../lib/password';
import { logHistory } from '../../lib/store';
import { useT } from '../../lib/i18n';
import { PasswordField } from '../PasswordField';
import { PackageInput, type LoadedPackage } from '../PackageInput';
import { Unlocker } from '../Unlocker';
import { useTask } from '../kit';

export function NotesExport({ open, onOpenChange, notes }: { open: boolean; onOpenChange: (o: boolean) => void; notes: Note[] }) {
  const t = useT();
  const [pw, setPw] = useState('');
  const task = useTask();
  const run = async () => {
    if (pw.length < 8) return toast.error(t('Password must be at least 8 characters.', 'رمز باید حداقل ۸ نویسه باشد.'));
    const data: NoteData[] = notes.map(({ title, body, category, tags }) => ({ title, body, category, tags }));
    const blob = await task.run(p => encryptPackage({ kind: 'notes', data: new Blob([JSON.stringify(data)]), meta: { mime: 'application/json', count: data.length }, key: { type: 'password', password: pw, iterations: currentIterations() }, onProgress: p }));
    await logHistory({ op: 'export', feature: 'notes', size: blob?.size, status: blob ? 'success' : 'failed' });
    if (blob) { downloadBlob(blob, `notes-backup-${stamp()}.cvlt`); setPw(''); onOpenChange(false); }
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('Export encrypted notes', 'خروجی رمزنگاری‌شده یادداشت‌ها')}</DialogTitle>
          <DialogDescription>{t(`${notes.length} notes will be encrypted into a .cvlt file with the password below.`, `${notes.length} یادداشت با رمز زیر در یک فایل .cvlt رمزنگاری می‌شوند.`)}</DialogDescription>
        </DialogHeader>
        <PasswordField label={t('Export password', 'رمز خروجی')} value={pw} onChange={setPw} showStrength allowGenerate />
        <Button onClick={run} disabled={task.busy}><Download className="h-4 w-4" />{task.busy ? t('Encrypting...', 'در حال رمزنگاری...') : t('Export', 'خروجی')}</Button>
      </DialogContent>
    </Dialog>
  );
}

export function NotesImport({ open, onOpenChange, vaultKey, onImported }: { open: boolean; onOpenChange: (o: boolean) => void; vaultKey: CryptoKey; onImported: () => void }) {
  const t = useT();
  const [pkg, setPkg] = useState<LoadedPackage | null>(null);
  return (
    <Dialog open={open} onOpenChange={o => { onOpenChange(o); if (!o) setPkg(null); }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t('Import encrypted notes', 'ورود یادداشت‌های رمزنگاری‌شده')}</DialogTitle>
          <DialogDescription>{t('Notes are decrypted with the export password, then re-encrypted with your vault key.', 'یادداشت‌ها با رمز خروجی رمزگشایی و سپس با کلید گاوصندوق شما دوباره رمزنگاری می‌شوند.')}</DialogDescription>
        </DialogHeader>
        {!pkg ? <PackageInput accept={['notes']} onLoad={setPkg} /> : (
          <Unlocker blob={pkg.blob} header={pkg.header} feature="notes-import" onResult={async r => {
            try {
              const list = JSON.parse(await r.data.text()) as NoteData[];
              for (const n of list) await saveNote(vaultKey, { title: String(n.title ?? ''), body: String(n.body ?? ''), category: String(n.category ?? ''), tags: Array.isArray(n.tags) ? n.tags.map(String) : [] });
              toast.success(t(`${list.length} notes imported`, `${list.length} یادداشت وارد شد`));
              onImported(); setPkg(null); onOpenChange(false);
            } catch { toast.error(t('The notes file is malformed.', 'فایل یادداشت نامعتبر است.')); }
          }} />
        )}
      </DialogContent>
    </Dialog>
  );
}
