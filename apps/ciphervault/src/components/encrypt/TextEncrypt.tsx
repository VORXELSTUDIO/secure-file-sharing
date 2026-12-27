import { Eraser, FileUp, Lock } from 'lucide-react';
import { useRef, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@project/components/ui/button';
import { Textarea } from '@project/components/ui/textarea';
import { armor, encryptPackage } from '../../lib/crypto/package';
import { formatBytes, te } from '../../lib/crypto/bytes';
import { stamp } from '../../lib/download';
import { useT } from '../../lib/i18n';
import { logHistory } from '../../lib/store';
import { buildKeySpec } from '../KeySourcePicker';
import { expiryTimestamp } from '../ExpiryField';
import { Panel, ProgressBar, useTask } from '../kit';
import { ShareActions } from '../ShareActions';
import { defaultOptions, EncryptOptionsPanel } from './EncryptOptions';

export function TextEncrypt() {
  const t = useT();
  const [text, setText] = useState('');
  const [opts, setOpts] = useState(defaultOptions);
  const [out, setOut] = useState<{ blob: Blob; text: string } | null>(null);
  const task = useTask();
  const fileInput = useRef<HTMLInputElement>(null);
  const bytes = te.encode(text).length;

  const encrypt = async () => {
    if (!text) return toast.error(t('Enter a message to encrypt.', 'پیامی برای رمزنگاری وارد کنید.'));
    const spec = buildKeySpec(opts.source, t);
    if (typeof spec === 'string') return toast.error(spec);
    const exp = expiryTimestamp(opts.expiry);
    if (opts.expiry.preset === 'custom' && (!exp || exp < Date.now())) return toast.error(t('Pick an expiry in the future.', 'زمان انقضا باید در آینده باشد.'));
    const res = await task.run(async (p, signal) => {
      const blob = await encryptPackage({ kind: 'text', data: new Blob([text]), meta: { mime: 'text/plain;charset=utf-8', exp }, key: spec, publicLabel: opts.label, onProgress: p, signal });
      return { blob, text: await armor(blob) };
    });
    await logHistory({ op: 'encrypt', feature: 'text', size: bytes, status: res ? 'success' : 'failed' });
    if (res) {
      setOut(res);
      toast.success(t('Message encrypted', 'پیام رمزنگاری شد'));
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
      <div className="space-y-6">
        <Panel
          title={t('Message', 'پیام')}
          actions={
            <div className="flex gap-1">
              <Button variant="ghost" size="sm" onClick={() => fileInput.current?.click()}><FileUp className="h-4 w-4" />{t('Load .txt', 'بارگذاری .txt')}</Button>
              <Button variant="ghost" size="sm" onClick={() => { setText(''); setOut(null); }}><Eraser className="h-4 w-4" />{t('Clear', 'پاک کردن')}</Button>
            </div>
          }
        >
          <Textarea value={text} onChange={e => setText(e.target.value)} dir="auto" rows={10} placeholder={t('Type or paste your confidential message...', 'پیام محرمانه خود را بنویسید یا جای‌گذاری کنید...')} className="min-h-[220px] resize-y text-[15px]" />
          <input ref={fileInput} type="file" accept=".txt,text/plain" className="hidden" onChange={async e => { const f = e.target.files?.[0]; if (f) setText(await f.text()); e.target.value = ''; }} />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-muted-foreground">{text.length.toLocaleString()} {t('characters', 'نویسه')} · {formatBytes(bytes)}</div>
            <Button onClick={encrypt} disabled={task.busy}><Lock className="h-4 w-4" />{t('Encrypt message', 'رمزنگاری پیام')}</Button>
          </div>
          {task.busy && <div className="mt-4"><ProgressBar value={task.progress ?? 0} label={t('Deriving key and encrypting...', 'در حال استخراج کلید و رمزنگاری...')} /></div>}
        </Panel>
        {out && (
          <Panel title={t('Encrypted output', 'خروجی رمزنگاری‌شده')}>
            <Textarea readOnly value={out.text} rows={6} className="mb-4 font-mono text-xs" dir="ltr" onFocus={e => e.target.select()} />
            <ShareActions blob={out.blob} filename={`message-${stamp()}.cvlt`} text={out.text} />
          </Panel>
        )}
      </div>
      <EncryptOptionsPanel value={opts} onChange={setOpts} />
    </div>
  );
}
