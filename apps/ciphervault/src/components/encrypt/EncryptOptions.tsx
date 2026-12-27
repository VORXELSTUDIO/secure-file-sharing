import { Input } from '@project/components/ui/input';
import { Label } from '@project/components/ui/label';
import { useT } from '../../lib/i18n';
import { ExpiryField, type Expiry } from '../ExpiryField';
import { KeySourcePicker, type KeySource } from '../KeySourcePicker';
import { Panel } from '../kit';

export type EncOptions = { source: KeySource; label: string; expiry: Expiry };
export const defaultOptions = (): EncOptions => ({
  source: { mode: 'password', password: '', confirm: '', key: '' },
  label: '',
  expiry: { preset: 'none' },
});

export function EncryptOptionsPanel({ value, onChange, hideExpiry }: { value: EncOptions; onChange: (v: EncOptions) => void; hideExpiry?: boolean }) {
  const t = useT();
  return (
    <Panel title={t('Encryption settings', 'تنظیمات رمزنگاری')}>
      <div className="space-y-5">
        <KeySourcePicker value={value.source} onChange={source => onChange({ ...value, source })} />
        <div className="space-y-1.5">
          <Label htmlFor="pub-label">{t('Public label (optional, authenticated, not encrypted)', 'برچسب عمومی (اختیاری، احرازشده، رمزنگاری‌نشده)')}</Label>
          <Input id="pub-label" value={value.label} maxLength={200} onChange={e => onChange({ ...value, label: e.target.value })} placeholder={t('e.g. Q4 vendor contracts', 'مثلاً قراردادهای فصل چهارم')} />
          <p className="text-xs text-muted-foreground">{t('Visible before decryption; any change to it makes decryption fail. Never put secrets here.', 'پیش از رمزگشایی قابل مشاهده است و هر تغییری در آن رمزگشایی را ناموفق می‌کند. اطلاعات محرمانه اینجا ننویسید.')}</p>
        </div>
        {!hideExpiry && <ExpiryField value={value.expiry} onChange={expiry => onChange({ ...value, expiry })} />}
      </div>
    </Panel>
  );
}
