import { createFileRoute } from '@tanstack/react-router';
import QRCode from 'qrcode';
import { Download, Lock, QrCode, RotateCcw, ScanLine, Save } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@project/components/ui/button';
import { Textarea } from '@project/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@project/components/ui/tabs';
import { armor, encryptPackage } from '../lib/crypto/package';
import { downloadBlob, downloadText, stamp } from '../lib/download';
import { errorMessage, useT } from '../lib/i18n';
import { safeErrorCode } from '../lib/crypto/primitives';
import { take } from '../lib/handoff';
import { logHistory } from '../lib/store';
import { CopyButton, Notice, PageHeader, Panel, useTask } from '../components/kit';
import { buildKeySpec, emptyKeySource, KeySourcePicker } from '../components/KeySourcePicker';
import { QR_MAX } from '../components/ShareActions';
import { QrScanner } from '../components/qr/QrScanner';
import { loadPackage, type LoadedPackage } from '../components/PackageInput';
import { Unlocker, type Decrypted } from '../components/Unlocker';
import { ResultView } from '../components/ResultView';

export const Route = createFileRoute('/qr')({
  head: () => ({ meta: [{ title: 'QR Secure Transfer - CipherVault' }] }),
  component: QrPage,
});

const WARN = 1200;

function QrPage() {
  const t = useT();
  const [initial] = useState(() => (typeof window === 'undefined' ? undefined : take('qrPayload')));
  return (
    <>
      <PageHeader icon={QrCode} title={t('QR Secure Transfer', 'انتقال امن QR')} desc={t('Move small encrypted messages between devices with a QR code. Only ciphertext goes into the code.', 'پیام‌های رمزنگاری‌شده کوچک را با کد QR بین دستگاه‌ها جابه‌جا کنید. فقط متن رمزی در کد قرار می‌گیرد.')} />
      <Tabs defaultValue="create">
        <TabsList className="mb-6">
          <TabsTrigger value="create" className="gap-2"><QrCode className="h-4 w-4" />{t('Create QR', 'ساخت QR')}</TabsTrigger>
          <TabsTrigger value="scan" className="gap-2"><ScanLine className="h-4 w-4" />{t('Scan & decrypt', 'اسکن و رمزگشایی')}</TabsTrigger>
        </TabsList>
        <TabsContent value="create"><CreateQr initial={initial} /></TabsContent>
        <TabsContent value="scan"><ScanQr /></TabsContent>
      </Tabs>
    </>
  );
}

function QrDisplay({ payload }: { payload: string }) {
  const t = useT();
  const [png, setPng] = useState('');
  useEffect(() => {
    QRCode.toDataURL(payload, { errorCorrectionLevel: 'L', margin: 2, width: 640 }).then(setPng).catch(() => setPng(''));
  }, [payload]);
  const tooBig = payload.length > QR_MAX;
  if (tooBig) return <Notice tone="warn">{t('This payload is too large for a reliable QR code. Download it as an encrypted file instead.', 'این محتوا برای کد QR بیش از حد بزرگ است. آن را به‌صورت فایل رمزنگاری‌شده دانلود کنید.')}</Notice>;
  return (
    <div className="space-y-4">
      {payload.length > WARN && <Notice tone="warn">{t('Large payload: dense QR codes may be hard to scan. Hold the camera steady and display it full size.', 'محتوای بزرگ: کدهای QR متراکم ممکن است سخت اسکن شوند. دوربین را ثابت نگه دارید و کد را در اندازه کامل نمایش دهید.')}</Notice>}
      {png && <div className="mx-auto w-full max-w-xs rounded-2xl bg-white p-3"><img src={png} alt={t('Encrypted QR code', 'کد QR رمزنگاری‌شده')} className="w-full" /></div>}
      <p className="text-center text-xs text-muted-foreground">{payload.length} / {QR_MAX} {t('characters', 'نویسه')}</p>
      <div className="flex flex-wrap justify-center gap-2">
        <Button variant="outline" size="sm" onClick={() => { const a = document.createElement('a'); a.href = png; a.download = `ciphervault-qr-${stamp()}.png`; a.click(); }}><Download className="h-4 w-4" />PNG</Button>
        <Button variant="outline" size="sm" onClick={async () => downloadBlob(new Blob([await QRCode.toString(payload, { type: 'svg', errorCorrectionLevel: 'L', margin: 2 })], { type: 'image/svg+xml' }), `ciphervault-qr-${stamp()}.svg`)}><Download className="h-4 w-4" />SVG</Button>
        <CopyButton text={payload} label={t('Copy payload', 'کپی محتوا')} />
        <Button variant="outline" size="sm" onClick={() => downloadText(payload, `qr-transfer-${stamp()}.cvlt.txt`)}><Save className="h-4 w-4" />{t('Save package', 'ذخیره بسته')}</Button>
      </div>
    </div>
  );
}

function CreateQr({ initial }: { initial?: string }) {
  const t = useT();
  const [text, setText] = useState('');
  const [source, setSource] = useState(emptyKeySource);
  const [out, setOut] = useState<{ payload: string; blob: Blob } | null>(initial ? { payload: initial, blob: new Blob() } : null);
  const task = useTask();
  const encrypt = async () => {
    if (!text) return toast.error(t('Enter a message.', 'پیامی وارد کنید.'));
    const spec = buildKeySpec(source, t);
    if (typeof spec === 'string') return toast.error(spec);
    const res = await task.run(async () => {
      const blob = await encryptPackage({ kind: 'text', data: new Blob([text]), meta: {}, key: spec });
      return { blob, payload: await armor(blob) };
    });
    await logHistory({ op: 'encrypt', feature: 'qr', size: text.length, status: res ? 'success' : 'failed' });
    if (res) setOut(res);
  };
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-6">
        <Panel title={t('Message', 'پیام')}>
          <Textarea value={text} onChange={e => setText(e.target.value)} rows={5} dir="auto" placeholder={t('Short message, e.g. a door code or Wi-Fi password', 'پیام کوتاه، مثلاً کد در یا رمز وای‌فای')} />
          <p className="mt-2 text-xs text-muted-foreground">{t('Fits roughly 1,800 characters of plain text. Keep it short for easy scanning.', 'تقریباً ۱۸۰۰ نویسه متن جا می‌شود. برای اسکن راحت آن را کوتاه نگه دارید.')}</p>
        </Panel>
        <Panel title={t('Protection', 'حفاظت')}>
          <KeySourcePicker value={source} onChange={setSource} />
          <Button className="mt-4" onClick={encrypt} disabled={task.busy}><Lock className="h-4 w-4" />{task.busy ? t('Encrypting...', 'در حال رمزنگاری...') : t('Encrypt & generate QR', 'رمزنگاری و ساخت QR')}</Button>
        </Panel>
      </div>
      <Panel title={t('Encrypted QR', 'QR رمزنگاری‌شده')}>
        {out ? (
          <>
            <QrDisplay payload={out.payload} />
            {out.payload.length > QR_MAX && out.blob.size > 0 && <Button className="mt-3" onClick={() => downloadBlob(out.blob, `message-${stamp()}.cvlt`)}><Download className="h-4 w-4" />.cvlt</Button>}
          </>
        ) : <div className="grid aspect-square max-h-80 place-items-center rounded-2xl border border-dashed border-border text-sm text-muted-foreground"><QrCode className="h-10 w-10 opacity-30" /></div>}
        <div className="mt-4"><Notice>{t('Never share the password inside or next to the QR code. Send it separately.', 'هرگز رمز را درون یا کنار کد QR به اشتراک نگذارید. آن را جداگانه ارسال کنید.')}</Notice></div>
      </Panel>
    </div>
  );
}

function ScanQr() {
  const t = useT();
  const [pkg, setPkg] = useState<LoadedPackage | null>(null);
  const [res, setRes] = useState<Decrypted | null>(null);
  const onScan = (s: string) => loadPackage(s, 'qr').then(setPkg).catch(e => toast.error(errorMessage(safeErrorCode(e), t)));
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      {!pkg && <Panel><QrScanner onResult={onScan} /></Panel>}
      {pkg && !res && <Panel title={t('QR payload loaded', 'محتوای QR بارگذاری شد')} actions={<Button size="sm" variant="ghost" onClick={() => setPkg(null)}><RotateCcw className="h-4 w-4" /></Button>}><Unlocker blob={pkg.blob} header={pkg.header} feature="qr" onResult={setRes} /></Panel>}
      {res && <Panel title={t('Decrypted and verified', 'رمزگشایی و تأیید شد')} actions={<Button size="sm" variant="outline" onClick={() => { setPkg(null); setRes(null); }}><RotateCcw className="h-4 w-4" /></Button>}><ResultView result={res} onInner={() => {}} /></Panel>}
    </div>
  );
}
