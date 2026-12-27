import { createFileRoute } from '@tanstack/react-router';
import { FileLock2, Layers, Lock, MessageSquareLock } from 'lucide-react';
import { z } from 'zod';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@project/components/ui/tabs';
import { useT } from '../lib/i18n';
import { PageHeader } from '../components/kit';
import { TextEncrypt } from '../components/encrypt/TextEncrypt';
import { FileEncrypt } from '../components/encrypt/FileEncrypt';
import { DualLock } from '../components/encrypt/DualLock';

export const Route = createFileRoute('/encrypt')({
  validateSearch: z.object({ tab: z.enum(['text', 'files', 'dual']).optional() }),
  head: () => ({ meta: [{ title: 'Encrypt - CipherVault' }] }),
  component: EncryptPage,
});

function EncryptPage() {
  const t = useT();
  const { tab = 'text' } = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <>
      <PageHeader icon={Lock} title={t('Encrypt', 'رمزنگاری')} desc={t('AES-256-GCM authenticated encryption, performed entirely in your browser.', 'رمزنگاری احرازشده AES-256-GCM، به‌طور کامل در مرورگر شما.')} />
      <Tabs value={tab} onValueChange={v => navigate({ search: { tab: v as 'text' }, replace: true })}>
        <TabsList className="mb-6 h-auto flex-wrap">
          <TabsTrigger value="text" className="gap-2"><MessageSquareLock className="h-4 w-4" />{t('Text', 'متن')}</TabsTrigger>
          <TabsTrigger value="files" className="gap-2"><FileLock2 className="h-4 w-4" />{t('Files', 'فایل‌ها')}</TabsTrigger>
          <TabsTrigger value="dual" className="gap-2"><Layers className="h-4 w-4" />{t('Dual Lock', 'قفل دوگانه')}</TabsTrigger>
        </TabsList>
        <TabsContent value="text"><TextEncrypt /></TabsContent>
        <TabsContent value="files"><FileEncrypt /></TabsContent>
        <TabsContent value="dual"><DualLock /></TabsContent>
      </Tabs>
    </>
  );
}
