import { KeyRound, RefreshCw, TextCursorInput } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Input } from '@project/components/ui/input';
import { Label } from '@project/components/ui/label';
import { Button } from '@project/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@project/components/ui/select';
import { cn } from '@project/components/lib/utils';
import { generateKeyString, parseKeyString } from '../lib/crypto/primitives';
import type { KeySpec } from '../lib/crypto/package';
import { currentIterations } from '../lib/password';
import { listKeys, saveSymKey, type SymKey } from '../lib/store';
import { useT } from '../lib/i18n';
import { PasswordField } from './PasswordField';
import { CopyButton, Notice } from './kit';
import { toast } from 'sonner';

export type KeySource = { mode: 'password' | 'key'; password: string; confirm: string; key: string };
export const emptyKeySource = (): KeySource => ({ mode: 'password', password: '', confirm: '', key: '' });

/** Validates the chosen key source; returns an error string or a KeySpec. */
export function buildKeySpec(s: KeySource, t: (en: string, fa: string) => string): KeySpec | string {
  if (s.mode === 'password') {
    if (s.password.length < 8) return t('Password must be at least 8 characters.', 'رمز باید حداقل ۸ نویسه باشد.');
    if (s.password !== s.confirm) return t('Passwords do not match.', 'رمزها یکسان نیستند.');
    return { type: 'password', password: s.password, iterations: currentIterations() };
  }
  try {
    return { type: 'key', raw: parseKeyString(s.key) };
  } catch {
    return t('Generate or paste a valid key (cvk1_...).', 'یک کلید معتبر بسازید یا وارد کنید (cvk1_...).');
  }
}

export function KeySourcePicker({ value, onChange, idPrefix = '' }: { value: KeySource; onChange: (v: KeySource) => void; idPrefix?: string }) {
  const t = useT();
  const [saved, setSaved] = useState<SymKey[]>([]);
  useEffect(() => {
    listKeys().then(k => setSaved(k.filter((x): x is SymKey => x.type === 'sym')));
  }, []);
  const set = (p: Partial<KeySource>) => onChange({ ...value, ...p });
  const tabs = [
    { id: 'password' as const, icon: TextCursorInput, label: t('Password', 'رمز عبور') },
    { id: 'key' as const, icon: KeyRound, label: t('Random key', 'کلید تصادفی') },
  ];
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-1 rounded-xl bg-muted p-1" role="tablist">
        {tabs.map(tb => (
          <button
            key={tb.id}
            type="button"
            role="tab"
            aria-selected={value.mode === tb.id}
            onClick={() => set({ mode: tb.id })}
            className={cn(
              'flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
              value.mode === tb.id ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground',
            )}
          >
            <tb.icon className="h-4 w-4" />
            {tb.label}
          </button>
        ))}
      </div>
      {value.mode === 'password' ? (
        <div className="space-y-3">
          <PasswordField label={t('Password', 'رمز عبور')} value={value.password} onChange={v => set({ password: v, confirm: value.confirm })} showStrength allowGenerate />
          <PasswordField label={t('Confirm password', 'تکرار رمز عبور')} value={value.confirm} onChange={v => set({ confirm: v })} error={value.confirm && value.confirm !== value.password ? t('Passwords do not match.', 'رمزها یکسان نیستند.') : undefined} />
          <p className="text-xs text-muted-foreground">
            PBKDF2-SHA256 · {currentIterations().toLocaleString()} {t('iterations · unique random salt', 'تکرار · نمک تصادفی یکتا')}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor={idPrefix + 'key'}>{t('256-bit key', 'کلید ۲۵۶ بیتی')}</Label>
            <div className="flex gap-2">
              <Input id={idPrefix + 'key'} value={value.key} onChange={e => set({ key: e.target.value })} placeholder="cvk1_..." className="min-w-0 font-mono text-xs" spellCheck={false} autoComplete="off" />
              <Button type="button" variant="outline" size="icon" onClick={() => set({ key: generateKeyString() })} aria-label={t('Generate key', 'ساخت کلید')} title={t('Generate key', 'ساخت کلید')}>
                <RefreshCw className="h-4 w-4" />
              </Button>
              <CopyButton text={value.key} size="icon" sensitive />
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {saved.length > 0 && (
              <Select onValueChange={id => set({ key: saved.find(s => s.id === id)?.key ?? '' })}>
                <SelectTrigger className="h-9 w-full sm:w-60"><SelectValue placeholder={t('Use a saved key', 'استفاده از کلید ذخیره‌شده')} /></SelectTrigger>
                <SelectContent>
                  {saved.map(s => <SelectItem key={s.id} value={s.id}>{s.label}</SelectItem>)}
                </SelectContent>
              </Select>
            )}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={!value.key || saved.some(s => s.key === value.key.trim())}
              onClick={async () => {
                try {
                  const rec = await saveSymKey(t('Key', 'کلید') + ' ' + new Date().toLocaleDateString(), value.key.trim());
                  setSaved(s => [rec, ...s]);
                  toast.success(t('Saved to Key Manager', 'در مدیریت کلید ذخیره شد'));
                } catch {
                  toast.error(t('Invalid key', 'کلید نامعتبر'));
                }
              }}
            >
              {t('Save to Key Manager', 'ذخیره در مدیریت کلید')}
            </Button>
          </div>
          <Notice tone="warn">{t('Anyone with this key can decrypt. Send it through a different channel than the encrypted data.', 'هر کس این کلید را داشته باشد می‌تواند رمزگشایی کند. آن را از کانالی جدا از داده رمزنگاری‌شده ارسال کنید.')}</Notice>
        </div>
      )}
    </div>
  );
}
