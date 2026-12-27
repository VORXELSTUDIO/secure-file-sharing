import { createFileRoute } from '@tanstack/react-router';
import { DatabaseBackup, Fingerprint, Lock, Unlock, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@project/components/ui/tabs';
import { useT } from '../lib/i18n';
import { getIdentity, listIdContacts, type IdContact, type Identity } from '../lib/identityStore';
import { PageHeader } from '../components/kit';
import { CreateIdentity, IdentityProfile } from '../components/identity/IdentityProfile';
import { IdContacts } from '../components/identity/IdContacts';
import { IdEncrypt } from '../components/identity/IdEncrypt';
import { IdDecrypt } from '../components/identity/IdDecrypt';
import { IdBackup } from '../components/identity/IdBackup';

export const Route = createFileRoute('/identity')({
  head: () => ({ meta: [{ title: 'Identity Encryption - CipherVault' }] }),
  component: IdentityPage,
});

function IdentityPage() {
  const t = useT();
  const [me, setMe] = useState<Identity | null | undefined>(undefined);
  const [contacts, setContacts] = useState<IdContact[]>([]);
  const reload = () => Promise.all([getIdentity(), listIdContacts()]).then(([i, c]) => { setMe(i ?? null); setContacts(c); });
  useEffect(() => { reload(); }, []);
  const tabs = [
    { v: 'profile', icon: Fingerprint, en: 'Profile', fa: 'پروفایل' },
    { v: 'contacts', icon: Users, en: 'Contacts', fa: 'مخاطبان' },
    { v: 'encrypt', icon: Lock, en: 'Encrypt', fa: 'رمزنگاری' },
    { v: 'decrypt', icon: Unlock, en: 'Decrypt', fa: 'رمزگشایی' },
    { v: 'backup', icon: DatabaseBackup, en: 'Backup & recovery', fa: 'پشتیبان و بازیابی' },
  ];
  return (
    <>
      <PageHeader icon={Fingerprint} title={t('Identity Encryption', 'رمزنگاری هویتی')}
        desc={t('A local identity (random 128-bit ID + RSA-OAEP key pair). Exchange identity cards, then encrypt for contacts with no shared password. IDs identify people; private keys provide the security.', 'هویت محلی (شناسه تصادفی ۱۲۸ بیتی + جفت‌کلید RSA-OAEP). کارت هویت مبادله کنید و بدون رمز مشترک برای مخاطبان رمزنگاری کنید. شناسه‌ها افراد را مشخص می‌کنند؛ امنیت از کلید خصوصی است.')} />
      {me === undefined ? <div className="h-64 animate-pulse rounded-2xl bg-muted/50" /> : (
        <Tabs defaultValue="profile">
          <div className="-mx-1 mb-6 overflow-x-auto px-1">
            <TabsList className="h-auto">
              {tabs.map(x => <TabsTrigger key={x.v} value={x.v} className="gap-2" disabled={!me && x.v !== 'profile' && x.v !== 'backup'}><x.icon className="h-4 w-4" />{t(x.en, x.fa)}</TabsTrigger>)}
            </TabsList>
          </div>
          <TabsContent value="profile">{me ? <IdentityProfile me={me} onChange={reload} /> : <CreateIdentity onCreated={reload} />}</TabsContent>
          {me && <TabsContent value="contacts"><IdContacts contacts={contacts} onChange={reload} /></TabsContent>}
          {me && <TabsContent value="encrypt"><IdEncrypt me={me} contacts={contacts} /></TabsContent>}
          {me && <TabsContent value="decrypt"><IdDecrypt me={me} contacts={contacts} /></TabsContent>}
          <TabsContent value="backup"><IdBackup me={me} onChange={reload} /></TabsContent>
        </Tabs>
      )}
    </>
  );
}
