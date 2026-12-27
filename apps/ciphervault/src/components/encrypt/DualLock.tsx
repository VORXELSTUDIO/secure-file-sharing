import { Layers, Lock } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@project/components/ui/button';
import { Textarea } from '@project/components/ui/textarea';
import { armor, encryptPackage, type KeySpec } from '../../lib/crypto/package';
import { safeFilename, stamp } from '../../lib/download';
import { useT } from '../../lib/i18n';
import { logHistory } from '../../lib/store';
import { buildKeySpec, emptyKeySource, KeySourcePicker } from '../KeySourcePicker';
import { FileDrop, FileRow } from '../FileDrop';
import { Notice, Panel, ProgressBar, useTask } from '../kit';
import { ShareActions } from '../ShareActions';

function sameSecret(a: KeySpec, b: KeySpec) {
  if (a.type === 'password' && b.type === 'password') return a.password === b.password;
  if (a.type === 'key' && b.type === 'key') return a.raw.every((x, i) => x === b.raw[i]);
  return false;
}

export function DualLock() {
  const t = useT();
  const [text, setText] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [l1, setL1] = useState(emptyKeySource);
  const [l2, setL2] = useState(emptyKeySource);
  const [out, setOut] = useState<{ blob: Blob; text?: string; name: string } | null>(null);
  const task = useTask();

  const encrypt = async () => {
    if (!text && !file) return toast.error(t('Add a message or a file.', 'یک پیام یا فایل اضافه کنید.'));
    const s1 = buildKeySpec(l1, t);
    if (typeof s1 === 'string') return toast.error(`${t('Layer 1', 'لایه ۱')}: ${s1}`);
    const s2 = buildKeySpec(l2, t);
    if (typeof s2 === 'string') return toast.error(`${t('Layer 2', 'لایه ۲')}: ${s2}`);
    if (sameSecret(s1, s2)) return toast.error(t('Use a different password or key for each layer.', 'برای هر لایه رمز یا کلید متفاوتی استفاده کنید.'));
    const res = await task.run(async (p, signal) => {
      const data: Blob = file ?? new Blob([text]);
      const inner = await encryptPackage({
        kind: file ? 'file' : 'text', data, signal, key: s1,
        meta: file ? { name: file.name, mime: file.type || 'application/octet-stream' } : { mime: 'text/plain;charset=utf-8' },
        onProgress: (d, tot) => p(d / 2, tot),
      });
      const outer = await encryptPackage({ kind: 'dual', data: inner, signal, key: s2, meta: { layer: 2 }, onProgress: (d, tot) => p(tot / 2 + d / 2, tot) });
      const name = file ? safeFilename(file.name) + '.dual.cvlt' : `dual-lock-${stamp()}.cvlt`;
      return { blob: outer, name, text: outer.size < 200_000 ? await armor(outer) : undefined };
    });
    await logHistory({ op: 'encrypt', feature: 'dual-lock', name: file?.name, size: file?.size ?? text.length, status: res ? 'success' : 'failed' });
    if (res) { setOut(res); toast.success(t('Dual Lock package created', 'بسته قفل دوگانه ساخته شد')); }
  };

  return (
    <div className="space-y-6">
      <Notice>
        {t(
          'Dual Lock encrypts your content with layer 1, then encrypts that result again with layer 2, each with its own independently derived or generated key and unique IVs. To open it, the recipient unlocks layer 2 first (outer), then layer 1 (inner). This lets you split trust between two secrets held by different people or sent over different channels. It is not "twice as secure" as one strong AES-256 layer.',
          'قفل دوگانه محتوا را ابتدا با لایه ۱ و سپس نتیجه را دوباره با لایه ۲ رمزنگاری می‌کند؛ هر لایه کلید مستقل و IV یکتای خود را دارد. برای باز کردن، گیرنده ابتدا لایه ۲ (بیرونی) و سپس لایه ۱ (درونی) را باز می‌کند. این روش اعتماد را بین دو رمز که نزد افراد مختلف یا از کانال‌های مختلف ارسال می‌شوند تقسیم می‌کند. این «دو برابر امن‌تر» از یک لایه قوی AES-256 نیست.',
        )}
      </Notice>
      <Panel title={t('Content', 'محتوا')}>
        {file ? <FileRow name={file.name} size={file.size} mime={file.type} onRemove={() => setFile(null)} /> : (
          <div className="space-y-3">
            <Textarea value={text} onChange={e => setText(e.target.value)} rows={5} dir="auto" placeholder={t('Type a message, or choose a file below', 'پیامی بنویسید یا فایلی انتخاب کنید')} />
            {!text && <FileDrop compact onFiles={fs => setFile(fs[0])} />}
          </div>
        )}
      </Panel>
      <div className="grid gap-6 md:grid-cols-2">
        <Panel title={t('Layer 1 - inner (opened last)', 'لایه ۱ - درونی (آخر باز می‌شود)')}><KeySourcePicker value={l1} onChange={setL1} idPrefix="l1" /></Panel>
        <Panel title={t('Layer 2 - outer (opened first)', 'لایه ۲ - بیرونی (اول باز می‌شود)')}><KeySourcePicker value={l2} onChange={setL2} idPrefix="l2" /></Panel>
      </div>
      <div className="flex justify-end"><Button onClick={encrypt} disabled={task.busy}><Layers className="h-4 w-4" /><Lock className="h-4 w-4" />{t('Create Dual Lock package', 'ساخت بسته قفل دوگانه')}</Button></div>
      {task.busy && <ProgressBar value={task.progress ?? 0} label={t('Encrypting both layers...', 'در حال رمزنگاری هر دو لایه...')} onCancel={task.cancel} />}
      {out && <Panel title={t('Dual Lock package', 'بسته قفل دوگانه')}><ShareActions blob={out.blob} filename={out.name} text={out.text} /></Panel>}
    </div>
  );
}
