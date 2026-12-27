import { FileText, Lock, ShieldAlert } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@project/components/ui/button';
import { Checkbox } from '@project/components/ui/checkbox';
import { Textarea } from '@project/components/ui/textarea';
import { Tabs, TabsList, TabsTrigger } from '@project/components/ui/tabs';
import { armor, encryptPackage } from '../../lib/crypto/package';
import { b64decode } from '../../lib/crypto/bytes';
import { formatId } from '../../lib/crypto/identity';
import { stamp } from '../../lib/download';
import { useT } from '../../lib/i18n';
import { logHistory } from '../../lib/store';
import type { IdContact, Identity } from '../../lib/identityStore';
import { FileDrop, FileRow } from '../FileDrop';
import { EmptyState, Notice, Panel, ProgressBar, useTask } from '../kit';
import { LINK_MAX, ShareActions } from '../ShareActions';

export function IdEncrypt({ me, contacts }: { me: Identity; contacts: IdContact[] }) {
  const t = useT();
  const [mode, setMode] = useState<'text' | 'file'>('text');
  const [text, setText] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [self, setSelf] = useState(true);
  const [out, setOut] = useState<{ blob: Blob; text?: string; name: string } | null>(null);
  const task = useTask();
  const toggle = (id: string) => setSel(s => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const chosen = contacts.filter(c => sel.has(c.id));

  const run = async () => {
    if (!chosen.length) return toast.error(t('Select at least one contact.', 'دست‌کم یک مخاطب انتخاب کنید.'));
    if (mode === 'text' ? !text : !file) return toast.error(t('Add a message or file.', 'پیام یا فایلی اضافه کنید.'));
    const recipients = [...chosen.map(c => ({ id: c.id, n: c.name, spki: c.spki })), ...(self ? [{ id: me.uid, n: me.name, spki: me.spki }] : [])];
    const res = await task.run(async (p, signal) => {
      const blob = await encryptPackage({
        kind: mode,
        data: mode === 'text' ? new Blob([text]) : file!,
        meta: { ...(mode === 'file' ? { name: file!.name, mime: file!.type } : {}), rcpt: recipients.map(r => ({ id: r.id, n: r.n })), from: { id: me.uid, n: me.name } },
        key: { type: 'identities', recipients: recipients.map(r => ({ id: r.id, spki: b64decode(r.spki) })) },
        onProgress: p,
        signal,
      });
      const armored = blob.size < LINK_MAX * 4 ? await armor(blob) : undefined;
      return { blob, text: armored, name: mode === 'file' ? `${file!.name}.cvlt` : `message-${stamp()}.cvlt` };
    });
    await logHistory({ op: 'encrypt', feature: 'identity', size: mode === 'text' ? text.length : file?.size, status: res ? 'success' : 'failed' });
    if (res) { setOut(res); toast.success(t(`Encrypted for ${recipients.length} identities`, `برای ${recipients.length} هویت رمزنگاری شد`)); }
  };

  if (!contacts.length) return <EmptyState icon={ShieldAlert} title={t('Add a contact first', 'ابتدا مخاطبی اضافه کنید')} desc={t('Identity encryption needs at least one saved contact card.', 'رمزنگاری هویتی دست‌کم به یک کارت مخاطب ذخیره‌شده نیاز دارد.')} />;
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-6">
        <Panel title={t('Recipients', 'گیرندگان')}>
          <div className="space-y-1.5">
            {contacts.map(c => (
              <label key={c.id} className="flex cursor-pointer items-center gap-3 rounded-lg border border-transparent px-3 py-2 transition-colors hover:border-border hover:bg-muted/50">
                <Checkbox checked={sel.has(c.id)} onCheckedChange={() => toggle(c.id)} />
                <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium" dir="auto">{c.name}</span>
                  <span className="block truncate font-mono text-[11px] text-muted-foreground" dir="ltr">{formatId(c.id)}</span></span>
                {!c.verified && <span className="text-[11px] text-amber-600 dark:text-amber-400">{t('unverified', 'تأییدنشده')}</span>}
              </label>
            ))}
            <label className="flex cursor-pointer items-center gap-3 border-t border-border/60 px-3 pt-3 text-sm"><Checkbox checked={self} onCheckedChange={v => setSelf(v === true)} />{t('Also encrypt to me, so I can reopen it', 'برای خودم هم رمزنگاری شود تا بتوانم دوباره باز کنم')}</label>
          </div>
          {chosen.some(c => !c.verified) && <div className="mt-3"><Notice tone="warn">{t('Some recipients are unverified. Compare fingerprints first if a swapped card is a risk.', 'برخی گیرندگان تأیید نشده‌اند. اگر جایگزینی کارت خطرساز است، ابتدا اثر انگشت را مقایسه کنید.')}</Notice></div>}
        </Panel>
        <Panel title={t('Content', 'محتوا')}>
          <Tabs value={mode} onValueChange={v => { setMode(v as 'text' | 'file'); setOut(null); }}>
            <TabsList className="mb-4"><TabsTrigger value="text">{t('Text', 'متن')}</TabsTrigger><TabsTrigger value="file">{t('File', 'فایل')}</TabsTrigger></TabsList>
          </Tabs>
          {mode === 'text' ? <Textarea value={text} onChange={e => setText(e.target.value)} rows={6} dir="auto" placeholder={t('Confidential message', 'پیام محرمانه')} />
            : file ? <FileRow name={file.name} size={file.size} mime={file.type} onRemove={() => setFile(null)} /> : <FileDrop onFiles={fs => setFile(fs[0])} />}
          <div className="mt-4">
            {task.busy ? <ProgressBar value={task.progress ?? 0} label={t('Encrypting...', 'در حال رمزنگاری...')} onCancel={task.cancel} />
              : <Button onClick={run}><Lock className="h-4 w-4" />{t('Encrypt for selected', 'رمزنگاری برای انتخاب‌شده‌ها')}</Button>}
          </div>
        </Panel>
      </div>
      <Panel title={t('Encrypted package', 'بسته رمزنگاری‌شده')}>
        {out ? <div className="space-y-4 animate-in fade-in-0 slide-in-from-bottom-2"><ShareActions blob={out.blob} filename={out.name} text={out.text} />
          <Notice tone="ok">{t('No password to send: each recipient opens it with their own private key. Recipient IDs are inside the encrypted metadata; the header only holds per-package blinded tags.', 'رمزی برای ارسال نیست: هر گیرنده با کلید خصوصی خودش باز می‌کند. شناسه گیرندگان داخل فراداده رمزنگاری‌شده است؛ سربرگ فقط برچسب‌های کورشده یکتا برای هر بسته دارد.')}</Notice></div>
          : <div className="grid min-h-60 place-items-center rounded-2xl border border-dashed border-border text-muted-foreground"><FileText className="h-10 w-10 opacity-30" /></div>}
      </Panel>
    </div>
  );
}
