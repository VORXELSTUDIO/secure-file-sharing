import { Eye, EyeOff, Wand2 } from 'lucide-react';
import { useId, useState } from 'react';
import { Input } from '@project/components/ui/input';
import { Label } from '@project/components/ui/label';
import { Button } from '@project/components/ui/button';
import { cn } from '@project/components/lib/utils';
import { generatePassword, passwordStrength } from '../lib/password';
import { useT } from '../lib/i18n';
import { CopyButton } from './kit';

export function PasswordField({ value, onChange, label, showStrength, allowGenerate, error, placeholder, autoFocus }: {
  value: string;
  onChange: (v: string) => void;
  label: string;
  showStrength?: boolean;
  allowGenerate?: boolean;
  error?: string;
  placeholder?: string;
  autoFocus?: boolean;
}) {
  const t = useT();
  const id = useId();
  const [visible, setVisible] = useState(false);
  const { score, bits } = passwordStrength(value);
  const labels = [
    t('Very weak', 'بسیار ضعیف'),
    t('Weak', 'ضعیف'),
    t('Fair', 'متوسط'),
    t('Strong', 'قوی'),
    t('Very strong', 'بسیار قوی'),
  ];
  const colors = ['bg-destructive', 'bg-orange-500', 'bg-amber-500', 'bg-emerald-500', 'bg-accent-foreground'];
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="flex gap-2">
        <div className="relative min-w-0 flex-1">
          <Input
            id={id}
            type={visible ? 'text' : 'password'}
            value={value}
            onChange={e => onChange(e.target.value)}
            autoComplete="new-password"
            spellCheck={false}
            placeholder={placeholder}
            autoFocus={autoFocus}
            className={cn('pe-10 font-mono', error && 'border-destructive')}
            aria-invalid={!!error}
          />
          <button
            type="button"
            onClick={() => setVisible(v => !v)}
            className="absolute inset-y-0 end-0 grid w-10 place-items-center text-muted-foreground hover:text-foreground"
            aria-label={visible ? t('Hide password', 'پنهان کردن رمز') : t('Show password', 'نمایش رمز')}
          >
            {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
        {allowGenerate && (
          <>
            <Button type="button" variant="outline" size="icon" onClick={() => { onChange(generatePassword(24)); setVisible(true); }} aria-label={t('Generate secure password', 'ساخت رمز امن')} title={t('Generate secure password', 'ساخت رمز امن')}>
              <Wand2 className="h-4 w-4" />
            </Button>
            <CopyButton text={value} size="icon" sensitive />
          </>
        )}
      </div>
      {error && <p className="text-xs text-destructive">{error}</p>}
      {showStrength && value && (
        <div className="space-y-1">
          <div className="flex gap-1">
            {[0, 1, 2, 3].map(i => (
              <div key={i} className={cn('h-1 flex-1 rounded-full', i < score ? colors[score] : 'bg-muted')} />
            ))}
          </div>
          <p className="text-xs text-muted-foreground">
            {labels[score]} · ~{bits} {t('bits estimated', 'بیت تخمینی')}
            {score < 3 && ' · ' + t('Use 16+ characters or a generated password.', 'از ۱۶ نویسه یا بیشتر یا رمز تولیدشده استفاده کنید.')}
          </p>
        </div>
      )}
    </div>
  );
}
