import { Clock } from 'lucide-react';
import { Label } from '@project/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@project/components/ui/select';
import { DateTimePicker } from '@project/components/ui/date-picker';
import { useT } from '../lib/i18n';

export type Expiry = { preset: string; custom?: Date };

export function expiryTimestamp(e: Expiry): number | undefined {
  const h = 3600_000;
  const map: Record<string, number> = { '1h': h, '24h': 24 * h, '7d': 168 * h, '30d': 720 * h };
  if (e.preset === 'custom') return e.custom?.getTime();
  return map[e.preset] ? Date.now() + map[e.preset] : undefined;
}

export function ExpiryField({ value, onChange }: { value: Expiry; onChange: (e: Expiry) => void }) {
  const t = useT();
  return (
    <div className="space-y-2">
      <Label className="flex items-center gap-2"><Clock className="h-3.5 w-3.5" />{t('Self-expiring package', 'بسته خودانقضا')}</Label>
      <div className="flex flex-wrap gap-2">
        <Select value={value.preset} onValueChange={p => onChange({ ...value, preset: p })}>
          <SelectTrigger className="w-full sm:w-48"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="none">{t('Never expires', 'بدون انقضا')}</SelectItem>
            <SelectItem value="1h">{t('1 hour', '۱ ساعت')}</SelectItem>
            <SelectItem value="24h">{t('24 hours', '۲۴ ساعت')}</SelectItem>
            <SelectItem value="7d">{t('7 days', '۷ روز')}</SelectItem>
            <SelectItem value="30d">{t('30 days', '۳۰ روز')}</SelectItem>
            <SelectItem value="custom">{t('Custom date & time', 'تاریخ و زمان دلخواه')}</SelectItem>
          </SelectContent>
        </Select>
        {value.preset === 'custom' && <DateTimePicker value={value.custom} onChange={d => onChange({ ...value, custom: d })} className="w-full sm:w-64" />}
      </div>
      {value.preset !== 'none' && (
        <p className="text-xs leading-relaxed text-muted-foreground">
          {t(
            'The expiry is stored inside the encrypted, authenticated metadata and enforced by CipherVault when opening. It is not remote deletion: anyone who already decrypted or copied the contents keeps them, a modified app could ignore it, and device clocks can be wrong.',
            'زمان انقضا درون فراداده رمزنگاری‌شده و احرازشده ذخیره می‌شود و هنگام باز کردن توسط CipherVault اعمال می‌شود. این حذف از راه دور نیست: کسی که محتوا را قبلاً رمزگشایی یا کپی کرده آن را نگه می‌دارد، نسخه دستکاری‌شده برنامه می‌تواند آن را نادیده بگیرد و ساعت دستگاه ممکن است نادرست باشد.',
          )}
        </p>
      )}
    </div>
  );
}
