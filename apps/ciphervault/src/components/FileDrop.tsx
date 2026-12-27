import { FileUp, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { cn } from '@project/components/lib/utils';
import { formatBytes } from '../lib/crypto/bytes';
import { useT } from '../lib/i18n';
import { FileIcon } from './FileIcon';

export function FileDrop({ onFiles, multiple, accept, hint, compact }: {
  onFiles: (files: File[]) => void;
  multiple?: boolean;
  accept?: string;
  hint?: string;
  compact?: boolean;
}) {
  const t = useT();
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => input.current?.click()}
      onKeyDown={e => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), input.current?.click())}
      onDragOver={e => { e.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={e => {
        e.preventDefault();
        setOver(false);
        const fs = Array.from(e.dataTransfer.files);
        if (fs.length) onFiles(multiple ? fs : fs.slice(0, 1));
      }}
      className={cn(
        'flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        compact ? 'px-4 py-5' : 'px-6 py-10',
        over ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50 hover:bg-muted/40',
      )}
    >
      <div className="grid h-10 w-10 place-items-center rounded-xl bg-primary/10 text-primary"><FileUp className="h-5 w-5" /></div>
      <div className="text-sm font-medium">
        {t('Drop files here or ', 'فایل‌ها را اینجا رها کنید یا ')}
        <span className="text-primary underline-offset-4 hover:underline">{t('browse', 'انتخاب کنید')}</span>
      </div>
      <div className="text-xs text-muted-foreground">{hint ?? t('Files never leave your device.', 'فایل‌ها هرگز از دستگاه شما خارج نمی‌شوند.')}</div>
      <input
        ref={input}
        type="file"
        className="hidden"
        multiple={multiple}
        accept={accept}
        onChange={e => {
          const fs = Array.from(e.target.files ?? []);
          if (fs.length) onFiles(fs);
          e.target.value = '';
        }}
      />
    </div>
  );
}

export function FileRow({ name, size, mime, onRemove, extra }: { name: string; size: number; mime?: string; onRemove?: () => void; extra?: React.ReactNode }) {
  const t = useT();
  return (
    <div className="flex items-center gap-3 rounded-xl border border-border bg-background/40 px-3 py-2.5">
      <FileIcon mime={mime} name={name} />
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-medium" dir="auto">{name}</div>
        <div className="truncate text-xs text-muted-foreground">{formatBytes(size)} · {mime || t('unknown type', 'نوع نامشخص')}</div>
      </div>
      {extra}
      {onRemove && (
        <button type="button" onClick={onRemove} className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground" aria-label={t('Remove', 'حذف')}>
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
