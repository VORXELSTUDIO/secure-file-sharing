import { createFileRoute, Link } from '@tanstack/react-router';
import { Fingerprint, ArrowRight, Boxes, Cpu, FileCheck2, KeyRound, Layers, Lock, NotebookPen, QrCode, ShieldCheck, Unlock, Users, WifiOff } from 'lucide-react';
import { useT } from '../lib/i18n';
import { Button } from '@project/components/ui/button';
import { SelfTest } from '../components/SelfTest';

export const Route = createFileRoute('/')({
  head: () => ({ meta: [{ title: 'CipherVault - Local encryption & secure sharing' }] }),
  component: Home,
});

function Home() {
  const t = useT();
  const tools = [
    { to: '/encrypt', icon: Lock, en: ['Encrypt text & files', 'AES-256-GCM with passwords or random keys, optional expiry.'], fa: ['رمزنگاری متن و فایل', 'AES-256-GCM با رمز یا کلید تصادفی، با انقضای اختیاری.'] },
    { to: '/decrypt', icon: Unlock, en: ['Decrypt anything', 'One place to open every CipherVault package, verified first.'], fa: ['رمزگشایی همه چیز', 'یک جا برای باز کردن هر بسته CipherVault، با تأیید اولیه.'] },
    { to: '/identity', icon: Fingerprint, en: ['Identity encryption', 'Numeric IDs + key pairs: encrypt for contacts with no shared password.'], fa: ['رمزنگاری هویتی', 'شناسه عددی + جفت‌کلید: بدون رمز مشترک برای مخاطبان رمزنگاری کنید.'] },
    { to: '/capsule', icon: Boxes, en: ['Secure Capsule', 'Messages and attachments sealed into a single package.'], fa: ['کپسول امن', 'پیام‌ها و پیوست‌ها در یک بسته مهر و موم‌شده.'] },
    { to: '/multi', icon: Users, en: ['Multi-recipient', 'One package, separate RSA-OAEP key envelopes per person.'], fa: ['چند گیرنده', 'یک بسته با پاکت کلید RSA-OAEP جدا برای هر نفر.'] },
    { to: '/encrypt', search: { tab: 'dual' }, icon: Layers, en: ['Dual Lock', 'Two independent layers, two secrets, two people.'], fa: ['قفل دوگانه', 'دو لایه مستقل، دو رمز، دو نفر.'] },
    { to: '/qr', icon: QrCode, en: ['QR transfer', 'Move short encrypted messages between devices.'], fa: ['انتقال QR', 'جابه‌جایی پیام‌های کوتاه رمزنگاری‌شده بین دستگاه‌ها.'] },
    { to: '/integrity', icon: FileCheck2, en: ['Integrity checker', 'Streamed SHA-256 hashing and file comparison.'], fa: ['بررسی یکپارچگی', 'هش SHA-256 جریانی و مقایسه فایل‌ها.'] },
    { to: '/notes', icon: NotebookPen, en: ['Secure notes', 'An encrypted notebook that never leaves this device.'], fa: ['یادداشت امن', 'دفترچه رمزنگاری‌شده‌ای که از این دستگاه خارج نمی‌شود.'] },
    { to: '/keys', icon: KeyRound, en: ['Key manager', 'Key pairs, shared keys, recipients and backups.'], fa: ['مدیریت کلید', 'جفت‌کلیدها، کلیدهای مشترک، گیرندگان و پشتیبان‌ها.'] },
  ];
  return (
    <div className="space-y-10">
      <section className="relative overflow-hidden rounded-3xl border border-border bg-card px-6 py-10 sm:px-10 sm:py-14">
        <div className="grid-bg pointer-events-none absolute inset-0 opacity-40 [mask-image:radial-gradient(ellipse_at_top_right,black,transparent_70%)]" />
        <div className="pointer-events-none absolute -end-24 -top-24 h-72 w-72 rounded-full bg-primary/20 blur-3xl" />
        <div className="relative max-w-2xl">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-accent-foreground/25 bg-accent/60 px-3 py-1 text-xs font-medium text-accent-foreground">
            <ShieldCheck className="h-3.5 w-3.5" />{t('Zero-upload. Zero-account.', 'بدون بارگذاری. بدون حساب کاربری.')}
          </div>
          <h1 className="text-3xl font-extrabold leading-[1.1] tracking-tight sm:text-5xl">
            {t('Encrypt it here.', 'همین‌جا رمزنگاری کنید.')}<br /><span className="text-primary">{t('Share it anywhere.', 'هر جا به اشتراک بگذارید.')}</span>
          </h1>
          <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-muted-foreground">
            {t('CipherVault encrypts messages, documents, photos and video inside your browser with audited Web Crypto primitives. Only ciphertext ever leaves your hands.', 'CipherVault پیام‌ها، اسناد، عکس‌ها و ویدیوها را با ابزارهای استاندارد Web Crypto درون مرورگر شما رمزنگاری می‌کند. فقط متن رمزی از دست شما خارج می‌شود.')}
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Button size="lg" asChild><Link to="/encrypt"><Lock className="h-4 w-4" />{t('Start encrypting', 'شروع رمزنگاری')}</Link></Button>
            <Button size="lg" variant="outline" asChild><Link to="/decrypt"><Unlock className="h-4 w-4" />{t('Open a package', 'باز کردن بسته')}</Link></Button>
          </div>
        </div>
        <div className="relative mt-10 grid gap-3 sm:grid-cols-3">
          {[
            { icon: Cpu, en: 'Runs on your device', fa: 'اجرا روی دستگاه شما', d: ['AES-256-GCM · PBKDF2 · RSA-OAEP', 'AES-256-GCM · PBKDF2 · RSA-OAEP'] },
            { icon: WifiOff, en: 'No backend for your data', fa: 'بدون سرور برای داده شما', d: ['No uploads, analytics or tracking', 'بدون بارگذاری، آنالیتیکس یا ردیابی'] },
            { icon: KeyRound, en: 'You hold the keys', fa: 'کلیدها دست شماست', d: ['Nothing to recover, nothing to leak', 'چیزی برای بازیابی یا نشت نیست'] },
          ].map(f => (
            <div key={f.en} className="glass-panel rounded-2xl p-4">
              <f.icon className="mb-2 h-4 w-4 text-accent-foreground" />
              <div className="text-sm font-semibold">{t(f.en, f.fa)}</div>
              <div className="text-xs text-muted-foreground">{t(f.d[0], f.d[1])}</div>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-4 text-sm font-semibold uppercase tracking-[0.14em] text-muted-foreground">{t('Toolkit', 'جعبه‌ابزار')}</h2>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {tools.map(tool => (
            <Link key={tool.en[0]} to={tool.to} search={(tool as { search?: object }).search as never} className="glass-panel glass-card group flex items-start gap-4 rounded-2xl p-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-primary/25 to-cyan-400/15 text-primary ring-1 ring-primary/20 transition-transform group-hover:scale-105"><tool.icon className="h-5 w-5" /></div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 font-semibold">{t(tool.en[0], tool.fa[0])}<ArrowRight className="h-3.5 w-3.5 opacity-0 transition-opacity group-hover:opacity-100 rtl:rotate-180" /></div>
                <p className="mt-1 text-sm text-muted-foreground">{t(tool.en[1], tool.fa[1])}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <SelfTest />
    </div>
  );
}
