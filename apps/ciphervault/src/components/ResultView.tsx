import { Link } from '@tanstack/react-router';
import { Clock, Download, Layers } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '@project/components/ui/button';
import { Textarea } from '@project/components/ui/textarea';
import { downloadText, stamp } from '../lib/download';
import { useT } from '../lib/i18n';
import { CopyButton, Notice } from './kit';
import { DecryptedFile } from './FilePreview';
import { CapsuleView } from './capsule/CapsuleView';
import type { Decrypted } from './Unlocker';

export function ResultView({ result, onInner }: { result: Decrypted; onInner: (blob: Blob) => void }) {
  const t = useT();
  const { header, meta, data } = result;
  const [text, setText] = useState('');
  useEffect(() => {
    if (header.k === 'text') data.text().then(setText);
  }, [data, header.k]);

  const expiry = meta.exp ? (
    <p className="flex items-center gap-2 text-xs text-muted-foreground"><Clock className="h-3.5 w-3.5" />{t('Expires', 'انقضا')}: {new Date(meta.exp).toLocaleString()}</p>
  ) : null;

  if (header.k === 'dual') {
    return (
      <div className="space-y-3">
        <Notice tone="ok">{t('Outer layer (layer 2) unlocked and verified. Now unlock the inner layer (layer 1) with its own password or key.', 'لایه بیرونی (لایه ۲) باز و تأیید شد. اکنون لایه درونی (لایه ۱) را با رمز یا کلید خودش باز کنید.')}</Notice>
        <Button onClick={() => onInner(data)}><Layers className="h-4 w-4" />{t('Continue to layer 1', 'ادامه به لایه ۱')}</Button>
      </div>
    );
  }
  if (header.k === 'text') {
    return (
      <div className="space-y-3">
        <Textarea readOnly value={text} rows={8} dir="auto" className="text-[15px]" />
        <div className="flex flex-wrap gap-2">
          <CopyButton text={text} sensitive />
          <Button variant="outline" size="sm" onClick={() => downloadText(text, `decrypted-${stamp()}.txt`)}><Download className="h-4 w-4" />.txt</Button>
        </div>
        {expiry}
      </div>
    );
  }
  if (header.k === 'file') {
    return <div className="space-y-3"><DecryptedFile name={meta.name || 'file'} mime={meta.mime || 'application/octet-stream'} blob={data} />{expiry}</div>;
  }
  if (header.k === 'capsule') return <div className="space-y-3"><CapsuleView data={data} />{expiry}</div>;
  return (
    <Notice>
      {header.k === 'keybackup'
        ? <>{t('This is a key backup. Restore it in the ', 'این یک پشتیبان کلید است. آن را در ')}<Link to="/keys" className="text-primary underline">{t('Key Manager', 'مدیریت کلید')}</Link>{t('.', ' بازیابی کنید.')}</>
        : <>{t('This is a notes export. Import it in ', 'این خروجی یادداشت‌ها است. آن را در ')}<Link to="/notes" className="text-primary underline">{t('Secure Notes', 'یادداشت امن')}</Link>{t('.', ' وارد کنید.')}</>}
    </Notice>
  );
}
