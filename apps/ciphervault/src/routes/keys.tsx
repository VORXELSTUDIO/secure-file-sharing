import { createFileRoute } from '@tanstack/react-router';
import { Copy, Download, FileKey2, KeyRound, Plus, ShieldCheck, UserPlus, UserRound } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@project/components/ui/button';
import { Input } from '@project/components/ui/input';
import { formatFingerprint, generateKeyString } from '../lib/crypto/primitives';
import { copyText, downloadText } from '../lib/download';
import { useT } from '../lib/i18n';
import {
  createPair, deleteContact, deleteKey, exportPublicKey, listContacts, listKeys, logHistory, saveSymKey, updateContact, updateKey,
  type Contact, type KeyRecord, type PairKey, type SymKey,
} from '../lib/store';
import { EmptyState, Notice, PageHeader, Panel } from '../components/kit';
import { KeyItem } from '../components/keys/KeyItem';
import { BackupPanel, PrivateBackupDialog } from '../components/keys/BackupPanel';
import { ImportContact } from '../components/keys/ImportContact';

export const Route = createFileRoute('/keys')({
  head: () => ({ meta: [{ title: 'Key Manager - CipherVault' }] }),
  component: KeysPage,
});

function KeysPage() {
  const t = useT();
  const [keys, setKeys] = useState<KeyRecord[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [pairLabel, setPairLabel] = useState('');
  const [symLabel, setSymLabel] = useState('');
  const [generating, setGenerating] = useState(false);
  const [backupPair, setBackupPair] = useState<PairKey | null>(null);
  const reload = () => Promise.all([listKeys(), listContacts()]).then(([k, c]) => { setKeys(k); setContacts(c); });
  useEffect(() => { reload(); }, []);
  const pairs = keys.filter((k): k is PairKey => k.type === 'pair');
  const syms = keys.filter((k): k is SymKey => k.type === 'sym');

  const genPair = async () => {
    setGenerating(true);
    try {
      await createPair(pairLabel.trim() || t('My key pair', 'جفت‌کلید من'));
      await logHistory({ op: 'keygen', feature: 'rsa-3072', status: 'success' });
      setPairLabel('');
      toast.success(t('RSA-3072 key pair generated. Back it up now.', 'جفت‌کلید RSA-3072 ساخته شد. اکنون از آن پشتیبان بگیرید.'));
      reload();
    } finally { setGenerating(false); }
  };
  const genSym = async () => {
    await saveSymKey(symLabel.trim() || t('Shared key', 'کلید مشترک'), generateKeyString());
    await logHistory({ op: 'keygen', feature: 'aes-256', status: 'success' });
    setSymLabel('');
    reload();
  };

  return (
    <>
      <PageHeader icon={KeyRound} title={t('Key Manager', 'مدیریت کلید')} desc={t('Generate, label, back up and share keys. Private keys are kept only in this browser\u2019s IndexedDB.', 'ساخت، برچسب‌گذاری، پشتیبان‌گیری و اشتراک کلیدها. کلیدهای خصوصی فقط در IndexedDB همین مرورگر نگهداری می‌شوند.')} />
      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title={t('My key pairs (RSA-OAEP 3072)', 'جفت‌کلیدهای من (RSA-OAEP 3072)')}>
          <form className="mb-4 flex gap-2" onSubmit={e => { e.preventDefault(); genPair(); }}>
            <Input value={pairLabel} onChange={e => setPairLabel(e.target.value)} placeholder={t('Label, e.g. Work laptop', 'برچسب، مثلاً لپ‌تاپ کاری')} dir="auto" className="min-w-0" />
            <Button type="submit" disabled={generating}><Plus className="h-4 w-4" />{generating ? t('Generating...', 'در حال ساخت...') : t('Generate', 'ساخت')}</Button>
          </form>
          <div className="space-y-2">
            {!pairs.length && <EmptyState icon={FileKey2} title={t('No key pairs', 'جفت‌کلیدی ندارید')} desc={t('Generate one to receive multi-recipient packages.', 'برای دریافت بسته‌های چند گیرنده یکی بسازید.')} />}
            {pairs.map(p => (
              <KeyItem key={p.id} icon={FileKey2} label={p.label} sub={formatFingerprint(p.fp)} tags={p.tags}
                actions={[
                  { label: t('Copy public key', 'کپی کلید عمومی'), icon: Copy, onClick: () => copyText(exportPublicKey(p.label, p.spki), t('Public key copied', 'کلید عمومی کپی شد')) },
                  { label: t('Download public key', 'دانلود کلید عمومی'), icon: Download, onClick: () => downloadText(exportPublicKey(p.label, p.spki), `${p.label}.cvpub.txt`) },
                  { label: t('Encrypted private key backup', 'پشتیبان رمزنگاری‌شده کلید خصوصی'), icon: ShieldCheck, onClick: () => setBackupPair(p) },
                ]}
                onRename={async (label, tags) => { await updateKey({ ...p, label, tags }); reload(); }}
                onDelete={async () => { await deleteKey(p.id); reload(); }}
                deleteWarning={t('Packages encrypted to this key cannot be opened without it. Make sure you have a backup.', 'بسته‌هایی که برای این کلید رمزنگاری شده‌اند بدون آن باز نمی‌شوند. مطمئن شوید پشتیبان دارید.')}
              />
            ))}
          </div>
        </Panel>

        <Panel title={t('Trusted recipients', 'گیرندگان مورد اعتماد')} actions={<ImportContact onAdded={reload} />}>
          <div className="space-y-2">
            {!contacts.length && <EmptyState icon={UserPlus} title={t('No recipients yet', 'هنوز گیرنده‌ای ندارید')} desc={t('Import a colleague\u2019s public key (CVPUB1...) to encrypt for them.', 'کلید عمومی همکار خود (CVPUB1...) را وارد کنید تا برای او رمزنگاری کنید.')} />}
            {contacts.map(c => (
              <KeyItem key={c.id} icon={UserRound} label={c.label} sub={formatFingerprint(c.fp)}
                actions={[{ label: t('Copy public key', 'کپی کلید عمومی'), icon: Copy, onClick: () => copyText(exportPublicKey(c.label, c.spki), t('Public key copied', 'کلید عمومی کپی شد')) }]}
                onRename={async label => { await updateContact({ ...c, label }); reload(); }}
                onDelete={async () => { await deleteContact(c.id); reload(); }}
                deleteWarning={t('You will no longer be able to encrypt for this recipient until you import their key again.', 'تا وارد کردن دوباره کلید، دیگر نمی‌توانید برای این گیرنده رمزنگاری کنید.')}
              />
            ))}
          </div>
        </Panel>

        <Panel title={t('Symmetric keys (AES-256)', 'کلیدهای متقارن (AES-256)')}>
          <form className="mb-4 flex gap-2" onSubmit={e => { e.preventDefault(); genSym(); }}>
            <Input value={symLabel} onChange={e => setSymLabel(e.target.value)} placeholder={t('Label, e.g. Warehouse team', 'برچسب، مثلاً تیم انبار')} dir="auto" className="min-w-0" />
            <Button type="submit"><Plus className="h-4 w-4" />{t('Generate', 'ساخت')}</Button>
          </form>
          <div className="space-y-2">
            {!syms.length && <EmptyState icon={KeyRound} title={t('No saved keys', 'کلید ذخیره‌شده‌ای ندارید')} desc={t('Random 256-bit keys are stronger than passwords. Share them over a separate channel.', 'کلیدهای تصادفی ۲۵۶ بیتی از رمز عبور قوی‌ترند. آن‌ها را از کانالی جداگانه به اشتراک بگذارید.')} />}
            {syms.map(s => (
              <KeyItem key={s.id} icon={KeyRound} label={s.label} sub={`ID ${s.kid}`} tags={s.tags}
                actions={[{ label: t('Copy key', 'کپی کلید'), icon: Copy, onClick: () => copyText(s.key, t('Key copied', 'کلید کپی شد'), true) }]}
                onRename={async (label, tags) => { await updateKey({ ...s, label, tags }); reload(); }}
                onDelete={async () => { await deleteKey(s.id); reload(); }}
                deleteWarning={t('Data encrypted with this key cannot be decrypted without a copy of it.', 'داده رمزنگاری‌شده با این کلید بدون نسخه‌ای از آن رمزگشایی نمی‌شود.')}
              />
            ))}
          </div>
        </Panel>

        <BackupPanel keys={keys} contacts={contacts} onRestored={reload} />
      </div>
      <div className="mt-6"><Notice tone="warn">{t('Keys live only in this browser profile. Clearing site data, using private browsing, or losing this device deletes them. Keep encrypted backups somewhere safe.', 'کلیدها فقط در این پروفایل مرورگر هستند. پاک کردن داده‌های سایت، مرور خصوصی یا گم شدن دستگاه آن‌ها را حذف می‌کند. پشتیبان‌های رمزنگاری‌شده را در جای امنی نگه دارید.')}</Notice></div>
      {backupPair && <PrivateBackupDialog pair={backupPair} onClose={() => setBackupPair(null)} />}
    </>
  );
}

