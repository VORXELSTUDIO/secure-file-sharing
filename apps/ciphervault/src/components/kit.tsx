import { AlertTriangle, Check, Copy, Loader2, X, type LucideIcon } from 'lucide-react';
import { useRef, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { Button } from '@project/components/ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@project/components/ui/alert-dialog';
import { cn } from '@project/components/lib/utils';
import { copyText } from '../lib/download';
import { errorMessage, useT } from '../lib/i18n';
import { safeErrorCode } from '../lib/crypto/primitives';

export function PageHeader({ icon: Icon, title, desc, actions }: { icon: LucideIcon; title: string; desc: string; actions?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
      <div className="flex min-w-0 items-start gap-4">
        <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-primary/25 to-cyan-400/15 text-primary ring-1 ring-primary/30 shadow-[0_10px_30px_-12px_hsl(var(--primary)/0.6)]">
          <Icon className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-[30px]">{title}</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{desc}</p>
        </div>
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({ title, children, className, actions }: { title?: string; children: ReactNode; className?: string; actions?: ReactNode }) {
  return (
    <section className={cn('glass-panel rounded-2xl p-5 sm:p-6 animate-rise', className)}>
      {(title || actions) && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          {title && <h2 className="text-sm font-semibold tracking-wide">{title}</h2>}
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

export function Notice({ tone = 'info', children }: { tone?: 'info' | 'warn' | 'ok'; children: ReactNode }) {
  return (
    <div
      className={cn(
        'flex gap-3 rounded-xl border p-3 text-[13px] leading-relaxed',
        tone === 'warn' && 'border-amber-500/30 bg-amber-500/10 text-foreground',
        tone === 'info' && 'border-accent-foreground/20 bg-accent/60 text-foreground',
        tone === 'ok' && 'border-emerald-500/30 bg-emerald-500/10 text-foreground animate-rise',
      )}
    >
      {tone === 'warn' ? <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" /> : <Check className="mt-0.5 h-4 w-4 shrink-0 text-accent-foreground" />}
      <div className="min-w-0">{children}</div>
    </div>
  );
}

export function CopyButton({ text, label, sensitive, size = 'sm', variant = 'outline' }: {
  text: string;
  label?: string;
  sensitive?: boolean;
  size?: 'sm' | 'default' | 'icon';
  variant?: 'outline' | 'ghost' | 'secondary' | 'default';
}) {
  const t = useT();
  const [done, setDone] = useState(false);
  return (
    <Button
      type="button"
      variant={variant}
      size={size}
      disabled={!text}
      onClick={async () => {
        await copyText(text, t('Copied to clipboard', 'در کلیپ‌بورد کپی شد'), sensitive);
        setDone(true);
        setTimeout(() => setDone(false), 1500);
      }}
    >
      {done ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
      {size !== 'icon' && (label ?? t('Copy', 'کپی'))}
    </Button>
  );
}

export function ProgressBar({ value, label, onCancel }: { value: number; label: string; onCancel?: () => void }) {
  const t = useT();
  const pct = Math.round(Math.min(1, Math.max(0, value)) * 100);
  return (
    <div className="space-y-2" role="status" aria-live="polite">
      <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
        <span className="flex items-center gap-2"><Loader2 className="h-3.5 w-3.5 animate-spin" />{label}</span>
        <span className="flex items-center gap-2 font-mono">
          {pct}%
          {onCancel && (
            <button type="button" onClick={onCancel} className="rounded p-0.5 hover:bg-muted" aria-label={t('Cancel', 'لغو')}>
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-muted">
         <div className="h-full rounded-full bg-gradient-to-r from-primary to-cyan-400 transition-[width] duration-150" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, desc, action }: { icon: LucideIcon; title: string; desc: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border px-6 py-14 text-center">
      <div className="mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-muted text-muted-foreground"><Icon className="h-5 w-5" /></div>
      <div className="font-semibold">{title}</div>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">{desc}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ConfirmDialog({ open, onOpenChange, title, desc, confirmLabel, onConfirm }: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  title: string;
  desc: string;
  confirmLabel: string;
  onConfirm: () => void;
}) {
  const t = useT();
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{desc}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t('Cancel', 'لغو')}</AlertDialogCancel>
          <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={onConfirm}>
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

/** Runs one async crypto job at a time with real progress, cancellation and translated errors. */
export function useTask() {
  const t = useT();
  const [progress, setProgress] = useState<number | null>(null);
  const ctrl = useRef<AbortController | null>(null);
  async function run<R>(
    fn: (p: (d: number, total: number) => void, signal: AbortSignal) => Promise<R>,
    onError?: (code: string) => void,
  ): Promise<R | undefined> {
    ctrl.current = new AbortController();
    setProgress(0);
    try {
      return await fn((d, total) => setProgress(total ? d / total : 1), ctrl.current.signal);
    } catch (e) {
      const code = safeErrorCode(e);
      toast.error(errorMessage(code, t));
      onError?.(code);
      return undefined;
    } finally {
      setProgress(null);
      ctrl.current = null;
    }
  }
  return { progress, busy: progress !== null, run, cancel: () => ctrl.current?.abort() };
}

export function Stat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="min-w-0 rounded-lg bg-muted/60 px-3 py-2">
      <div className="text-[11px] uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className="truncate font-mono text-sm">{value}</div>
    </div>
  );
}
