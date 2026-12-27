import { createFileRoute } from '@tanstack/react-router';
import { Settings, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@project/components/ui/button';
import { Switch } from '@project/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@project/components/ui/select';
import { DEFAULT_ITERATIONS, MIN_ITERATIONS } from '../lib/crypto/primitives';
import { idb, STORES } from '../lib/idb';
import { useT } from '../lib/i18n';
import { setSettings, useSettings } from '../lib/settings';
import { ConfirmDialog, PageHeader, Panel } from '../components/kit';
import type { ReactNode } from 'react';

export const Route = createFileRoute('/settings')({
  head: () => ({ meta: [{ title: 'Settings - CipherVault' }] }),
  component: SettingsPage,
});

function Row({ title, desc, children }: { title: string; desc: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border py-4 last:border-0">
      <div className="min-w-0 flex-1 basis-64">
        <div className="text-sm font-medium">{title}</div>
        <div className="text-xs text-muted-foreground">{desc}</div>
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

function SettingsPage() {
  const t = useT();
  const s = useSettings();
  const [wipe, setWipe] = useState(false);
  const iterOpts = [MIN_ITERATIONS, 310_000, DEFAULT_ITERATIONS, 1_000_000, 2_000_000];
  return (
    <>
      <PageHeader icon={Settings} title={t('Settings', 'تنظیمات')} desc={t('Preferences are stored in this browser. Passwords and keys are never saved here.', 'تنظیمات در همین مرورگر ذخیره می‌شوند. رمزها و کلیدها هرگز اینجا ذخیره نمی‌شوند.')} />
      <div className="mx-auto max-w-3xl space-y-6">
        <Panel title={t('Appearance', 'ظاهر')}>
          <Row title={t('Theme', 'پوسته')} desc={t('Dark is the default.', 'پیش‌فرض تیره است.')}>
            <Select value={s.theme} onValueChange={v => setSettings({ theme: v as 'dark' })}>
              <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="dark">{t('Dark', 'تیره')}</SelectItem><SelectItem value="light">{t('Light', 'روشن')}</SelectItem></SelectContent>
            </Select>
          </Row>
          <Row title={t('Language', 'زبان')} desc={t('Persian switches the interface to right-to-left.', 'فارسی رابط را راست‌به‌چپ می‌کند.')}>
            <Select value={s.lang} onValueChange={v => setSettings({ lang: v as 'en' })}>
              <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="en">English</SelectItem><SelectItem value="fa">فارسی</SelectItem></SelectContent>
            </Select>
          </Row>
        </Panel>
        <Panel title={t('Security', 'امنیت')}>
          <Row title={t('PBKDF2 iterations', 'تعداد تکرار PBKDF2')} desc={t('Higher is slower to brute-force, and slower to encrypt and decrypt. Stored in each package, so old packages still open.', 'عدد بالاتر حمله جستجوی کامل را کندتر می‌کند ولی رمزنگاری را هم کند می‌کند. در هر بسته ذخیره می‌شود، پس بسته‌های قدیمی همچنان باز می‌شوند.')}>
            <Select value={String(s.iterations)} onValueChange={v => setSettings({ iterations: Number(v) })}>
              <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
              <SelectContent>{iterOpts.map(n => <SelectItem key={n} value={String(n)}>{n.toLocaleString()}{n === DEFAULT_ITERATIONS ? ` (${t('recommended', 'پیشنهادی')})` : ''}</SelectItem>)}</SelectContent>
            </Select>
          </Row>
          <Row title={t('Notes auto-lock', 'قفل خودکار یادداشت‌ها')} desc={t('Lock the notes vault after inactivity.', 'گاوصندوق یادداشت پس از بی‌فعالیتی قفل شود.')}>
            <Select value={String(s.autoLockMinutes)} onValueChange={v => setSettings({ autoLockMinutes: Number(v) })}>
              <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
              <SelectContent>{[0, 1, 5, 15, 30].map(n => <SelectItem key={n} value={String(n)}>{n ? t(`${n} min`, `${n} دقیقه`) : t('Off', 'خاموش')}</SelectItem>)}</SelectContent>
            </Select>
          </Row>
          <Row title={t('Clear clipboard', 'پاک کردن کلیپ‌بورد')} desc={t('After copying a password, key or decrypted text, clear it from the clipboard if unchanged.', 'پس از کپی رمز، کلید یا متن رمزگشایی‌شده، در صورت عدم تغییر از کلیپ‌بورد پاک شود.')}>
            <Select value={String(s.clipboardClearSeconds)} onValueChange={v => setSettings({ clipboardClearSeconds: Number(v) })}>
              <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
              <SelectContent>{[0, 30, 60, 120].map(n => <SelectItem key={n} value={String(n)}>{n ? t(`${n} s`, `${n} ثانیه`) : t('Never', 'هرگز')}</SelectItem>)}</SelectContent>
            </Select>
          </Row>
          <Row title={t('Local history', 'تاریخچه محلی')} desc={t('Keep a safe activity log on this device.', 'گزارش فعالیت امن روی این دستگاه نگه داشته شود.')}>
            <Switch checked={s.historyEnabled} onCheckedChange={v => setSettings({ historyEnabled: v })} />
          </Row>
        </Panel>
        <Panel title={t('Danger zone', 'منطقه خطر')}>
          <Row title={t('Erase all local data', 'پاک کردن همه داده‌های محلی')} desc={t('Deletes keys, recipients, encrypted notes and history from this browser.', 'کلیدها، گیرندگان، یادداشت‌های رمزنگاری‌شده و تاریخچه را از این مرورگر حذف می‌کند.')}>
            <Button variant="destructive" onClick={() => setWipe(true)}><Trash2 className="h-4 w-4" />{t('Erase', 'پاک کردن')}</Button>
          </Row>
        </Panel>
      </div>
      <ConfirmDialog open={wipe} onOpenChange={setWipe} title={t('Erase all local data?', 'همه داده‌های محلی پاک شود؟')} desc={t('Private keys and notes without a backup will be lost forever.', 'کلیدهای خصوصی و یادداشت‌های بدون پشتیبان برای همیشه از بین می‌روند.')} confirmLabel={t('Erase everything', 'پاک کردن همه')}
        onConfirm={async () => { for (const st of STORES) await idb.clear(st); toast.success(t('Local data erased', 'داده‌های محلی پاک شد')); }} />
    </>
  );
}
