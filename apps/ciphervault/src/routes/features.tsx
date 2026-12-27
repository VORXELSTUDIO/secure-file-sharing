import { createFileRoute, Link } from '@tanstack/react-router';
import { ArrowUpRight, Check, Sparkles } from 'lucide-react';
import { useT } from '../lib/i18n';
import { FEATURES } from '../lib/features';
import { Notice } from '../components/kit';

export const Route = createFileRoute('/features')({
  head: () => ({ meta: [{ title: 'Features - CipherVault' }] }),
  component: FeaturesPage,
});

function FeaturesPage() {
  const t = useT();
  return (
    <>
      <section className="glass-panel relative mb-10 overflow-hidden rounded-3xl p-8 sm:p-10">
        <div className="pointer-events-none absolute -end-20 -top-24 h-72 w-72 rounded-full bg-primary/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 start-10 h-64 w-64 rounded-full bg-cyan-400/15 blur-3xl" />
        <div className="relative">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-medium text-primary"><Sparkles className="h-3.5 w-3.5" />{t('Everything runs in your browser', 'همه‌چیز در مرورگر شما اجرا می‌شود')}</div>
          <h1 className="max-w-2xl text-3xl font-extrabold tracking-tight sm:text-4xl">
            {t('Every capability, ', 'همه قابلیت‌ها، ')}<span className="text-gradient">{t('honestly listed', 'صادقانه فهرست‌شده')}</span>
          </h1>
          <p className="mt-3 max-w-2xl text-sm text-muted-foreground sm:text-base">{t('This page lists only what CipherVault actually does today. Every card links to the tool that implements it.', 'این صفحه فقط کارهایی را فهرست می‌کند که CipherVault امروز واقعاً انجام می‌دهد. هر کارت به ابزار مربوط پیوند دارد.')}</p>
        </div>
      </section>
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {FEATURES.map((f, i) => (
          <Link key={f.en} to={f.to} className="glass-panel glass-card group relative flex flex-col rounded-2xl p-6 animate-rise" style={{ animationDelay: `${Math.min(i, 10) * 40}ms` }}>
            <div className="mb-4 flex items-center justify-between">
              <div className="grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br from-primary/25 to-cyan-400/15 text-primary ring-1 ring-primary/25 transition-transform duration-300 group-hover:scale-105"><f.icon className="h-5 w-5" /></div>
              <ArrowUpRight className="h-4 w-4 text-muted-foreground opacity-0 transition-all group-hover:opacity-100 rtl:-scale-x-100" />
            </div>
            <h2 className="mb-3 font-semibold">{t(f.en, f.fa)}</h2>
            <ul className="space-y-2">
              {f.items.map(([en, fa]) => (
                <li key={en} className="flex gap-2 text-[13px] leading-relaxed text-muted-foreground"><Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-500" /><span>{t(en, fa)}</span></li>
              ))}
            </ul>
          </Link>
        ))}
      </div>
      <div className="mt-8"><Notice tone="warn">{t('Limits, stated plainly: there is no account recovery, no remote deletion (expiry is enforced by this app), no sender signatures, and no cloud sync. Keys exist only on devices where you created or restored them.', 'محدودیت‌ها به‌روشنی: بازیابی حساب، حذف از راه دور (انقضا توسط همین برنامه اعمال می‌شود)، امضای فرستنده و همگام‌سازی ابری وجود ندارد. کلیدها فقط در دستگاه‌هایی هستند که آن‌ها را ساخته یا بازیابی کرده‌اید.')}</Notice></div>
    </>
  );
}
