import { Link, useRouterState } from '@tanstack/react-router';
import { Languages, Menu, Moon, Sun } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { Button } from '@project/components/ui/button';
import { Sheet, SheetContent, SheetTitle } from '@project/components/ui/sheet';
import { cn } from '@project/components/lib/utils';
import { NAV } from '../lib/nav';
import { useT } from '../lib/i18n';
import { applyDocument, getSettings, setSettings, useSettings } from '../lib/settings';
import { Logo } from './Logo';

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const t = useT();
  const path = useRouterState({ select: s => s.location.pathname });
  const groups = [
    { id: 'main', en: 'Core', fa: 'اصلی' },
    { id: 'tools', en: 'Tools', fa: 'ابزارها' },
    { id: 'vault', en: 'Vault', fa: 'گاوصندوق' },
  ] as const;
  return (
    <nav className="flex flex-col gap-5" aria-label={t('Main navigation', 'ناوبری اصلی')}>
      {groups.map(g => (
        <div key={g.id} className="flex flex-col gap-0.5">
          <div className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground/70">{t(g.en, g.fa)}</div>
          {NAV.filter(n => n.group === g.id).map(n => {
            const active = n.to === '/' ? path === '/' : path.startsWith(n.to);
            return (
              <Link
                key={n.to}
                to={n.to}
                onClick={onNavigate}
                className={cn(
                  'group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  active ? 'bg-primary/12 text-foreground' : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                )}
              >
                <n.icon className={cn('h-4 w-4 shrink-0', active ? 'text-primary' : 'opacity-70 group-hover:opacity-100')} />
                <span className="truncate">{t(n.en, n.fa)}</span>
                {active && <span className="ms-auto h-1.5 w-1.5 rounded-full bg-primary" />}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

function Toggles() {
  const s = useSettings();
  const t = useT();
  return (
    <div className="flex gap-2">
      <Button
        variant="outline"
        size="sm"
        className="flex-1"
        onClick={() => setSettings({ theme: s.theme === 'dark' ? 'light' : 'dark' })}
        aria-label={t('Toggle theme', 'تغییر پوسته')}
      >
        {s.theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        {s.theme === 'dark' ? t('Light', 'روشن') : t('Dark', 'تیره')}
      </Button>
      <Button variant="outline" size="sm" className="flex-1" onClick={() => setSettings({ lang: s.lang === 'en' ? 'fa' : 'en' })}>
        <Languages className="h-4 w-4" />
        {s.lang === 'en' ? 'فارسی' : 'English'}
      </Button>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const t = useT();
  const s = useSettings();
  useEffect(() => {
    applyDocument(getSettings());
  }, []);
  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 start-0 z-30 hidden w-64 flex-col border-e border-border bg-card/40 backdrop-blur-xl lg:flex">
        <div className="flex h-16 items-center px-5">
          <Link to="/"><Logo /></Link>
        </div>
        <div className="flex-1 overflow-y-auto px-3 py-2">
          <NavLinks />
        </div>
        <div className="space-y-3 border-t border-border p-4">
          <Toggles />
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            {t('All cryptography runs locally in this browser.', 'تمام عملیات رمزنگاری به‌صورت محلی در همین مرورگر انجام می‌شود.')}
          </p>
        </div>
      </aside>
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-2 border-b border-border bg-background/80 px-4 backdrop-blur-xl lg:hidden">
        <Link to="/"><Logo /></Link>
        <Button variant="ghost" size="icon" onClick={() => setOpen(true)} aria-label={t('Open menu', 'باز کردن منو')}>
          <Menu className="h-5 w-5" />
        </Button>
      </header>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side={s.lang === 'fa' ? 'right' : 'left'} className="flex w-72 flex-col gap-4 overflow-y-auto p-4">
          <SheetTitle className="sr-only">{t('Navigation', 'ناوبری')}</SheetTitle>
          <Logo />
          <NavLinks onNavigate={() => setOpen(false)} />
          <div className="mt-auto"><Toggles /></div>
        </SheetContent>
      </Sheet>
      <main className="lg:ps-64">
        <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-10 lg:py-10">{children}</div>
      </main>
    </div>
  );
}
