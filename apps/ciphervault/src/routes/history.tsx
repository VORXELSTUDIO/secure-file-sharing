import { createFileRoute, Link } from '@tanstack/react-router';
import { Download, History, Search, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Button } from '@project/components/ui/button';
import { Input } from '@project/components/ui/input';
import { Badge } from '@project/components/ui/badge';
import { Switch } from '@project/components/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@project/components/ui/table';
import { formatBytes } from '../lib/crypto/bytes';
import { downloadText, stamp } from '../lib/download';
import { useT } from '../lib/i18n';
import { setSettings, useSettings } from '../lib/settings';
import { clearHistory, listHistory, type HistoryEntry } from '../lib/store';
import { ConfirmDialog, EmptyState, Notice, PageHeader, Panel } from '../components/kit';

export const Route = createFileRoute('/history')({
  head: () => ({ meta: [{ title: 'Local History - CipherVault' }] }),
  component: HistoryPage,
});

const PAGE = 25;

function HistoryPage() {
  const t = useT();
  const s = useSettings();
  const [rows, setRows] = useState<HistoryEntry[]>([]);
  const [q, setQ] = useState('');
  const [page, setPage] = useState(0);
  const [confirm, setConfirm] = useState(false);
  useEffect(() => { listHistory().then(setRows); }, []);
  const filtered = useMemo(() => rows.filter(r => !q || `${r.op} ${r.feature} ${r.name ?? ''} ${r.status}`.toLowerCase().includes(q.toLowerCase())), [rows, q]);
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE));
  const view = filtered.slice(page * PAGE, page * PAGE + PAGE);

  const exportLog = () => {
    const csv = ['timestamp,operation,feature,name,size_bytes,status', ...rows.map(r => [new Date(r.ts).toISOString(), r.op, r.feature, JSON.stringify(r.name ?? ''), r.size ?? '', r.status].join(','))].join('\n');
    downloadText(csv, `ciphervault-activity-${stamp()}.csv`, 'text/csv');
  };

  return (
    <>
      <PageHeader icon={History} title={t('Local History', 'تاریخچه محلی')} desc={t('A private activity log stored only in this browser. It never records plaintext, passwords, keys or decrypted contents.', 'گزارش فعالیت خصوصی که فقط در این مرورگر ذخیره می‌شود. هرگز متن ساده، رمز، کلید یا محتوای رمزگشایی‌شده ثبت نمی‌شود.')}
        actions={<>
          <Button variant="outline" onClick={exportLog} disabled={!rows.length}><Download className="h-4 w-4" />{t('Export CSV', 'خروجی CSV')}</Button>
          <Button variant="outline" onClick={() => setConfirm(true)} disabled={!rows.length}><Trash2 className="h-4 w-4" />{t('Clear', 'پاک کردن')}</Button>
        </>}
      />
      <Panel className="mb-6">
        <label className="flex items-center justify-between gap-4">
          <div>
            <div className="text-sm font-medium">{t('Record activity history', 'ثبت تاریخچه فعالیت')}</div>
            <div className="text-xs text-muted-foreground">{t('Records operation type, file name, size, time and status.', 'نوع عملیات، نام فایل، اندازه، زمان و وضعیت را ثبت می‌کند.')}</div>
          </div>
          <Switch checked={s.historyEnabled} onCheckedChange={v => setSettings({ historyEnabled: v })} />
        </label>
      </Panel>
      {!rows.length ? (
        <EmptyState icon={History} title={t('No activity yet', 'هنوز فعالیتی ثبت نشده')} desc={s.historyEnabled ? t('Encrypt or decrypt something and it will appear here.', 'چیزی رمزنگاری یا رمزگشایی کنید تا اینجا نمایش داده شود.') : t('History is turned off.', 'تاریخچه خاموش است.')} action={<Button asChild><Link to="/encrypt">{t('Encrypt something', 'رمزنگاری')}</Link></Button>} />
      ) : (
        <Panel>
          <div className="relative mb-4 max-w-sm">
            <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={q} onChange={e => { setQ(e.target.value); setPage(0); }} placeholder={t('Filter', 'فیلتر')} className="ps-9" />
          </div>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader><TableRow>
                <TableHead>{t('Time', 'زمان')}</TableHead><TableHead>{t('Operation', 'عملیات')}</TableHead><TableHead>{t('Feature', 'بخش')}</TableHead>
                <TableHead>{t('Name', 'نام')}</TableHead><TableHead>{t('Size', 'اندازه')}</TableHead><TableHead>{t('Status', 'وضعیت')}</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {view.map(r => (
                  <TableRow key={r.id}>
                    <TableCell className="whitespace-nowrap text-xs">{new Date(r.ts).toLocaleString()}</TableCell>
                    <TableCell className="capitalize">{r.op}</TableCell>
                    <TableCell className="text-muted-foreground">{r.feature}</TableCell>
                    <TableCell className="max-w-[220px] truncate" dir="auto">{r.name ?? '-'}</TableCell>
                    <TableCell className="whitespace-nowrap font-mono text-xs">{r.size != null ? formatBytes(r.size) : '-'}</TableCell>
                    <TableCell><Badge variant={r.status === 'success' ? 'secondary' : 'destructive'}>{r.status}</Badge></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          {pages > 1 && (
            <div className="mt-4 flex items-center justify-end gap-2 text-xs text-muted-foreground">
              <Button size="sm" variant="outline" disabled={page === 0} onClick={() => setPage(p => p - 1)}>{t('Previous', 'قبلی')}</Button>
              {page + 1} / {pages}
              <Button size="sm" variant="outline" disabled={page >= pages - 1} onClick={() => setPage(p => p + 1)}>{t('Next', 'بعدی')}</Button>
            </div>
          )}
        </Panel>
      )}
      <div className="mt-6"><Notice>{t('File names can be sensitive. Turn history off if you do not want them stored on this device.', 'نام فایل‌ها ممکن است حساس باشند. اگر نمی‌خواهید روی این دستگاه ذخیره شوند، تاریخچه را خاموش کنید.')}</Notice></div>
      <ConfirmDialog open={confirm} onOpenChange={setConfirm} title={t('Clear all history?', 'همه تاریخچه پاک شود؟')} desc={t('This permanently deletes the activity log from this browser.', 'گزارش فعالیت برای همیشه از این مرورگر حذف می‌شود.')} confirmLabel={t('Clear history', 'پاک کردن تاریخچه')} onConfirm={async () => { await clearHistory(); setRows([]); }} />
    </>
  );
}
