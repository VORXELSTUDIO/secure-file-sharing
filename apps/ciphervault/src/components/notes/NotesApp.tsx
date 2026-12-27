import { FileDown, FileUp, Lock, NotebookPen, Plus, Search, Timer } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@project/components/ui/button';
import { Input } from '@project/components/ui/input';
import { Badge } from '@project/components/ui/badge';
import { cn } from '@project/components/lib/utils';
import { loadNotes, type Note } from '../../lib/notesVault';
import { useSettings } from '../../lib/settings';
import { useT } from '../../lib/i18n';
import { EmptyState, Panel } from '../kit';
import { NoteEditor } from './NoteEditor';
import { NotesExport, NotesImport } from './NotesTransfer';

function useAutoLock(minutes: number, onLock: () => void) {
  useEffect(() => {
    if (!minutes) return;
    let timer = setTimeout(onLock, minutes * 60_000);
    const reset = () => { clearTimeout(timer); timer = setTimeout(onLock, minutes * 60_000); };
    const evs = ['pointerdown', 'keydown', 'scroll', 'pointermove'];
    evs.forEach(e => window.addEventListener(e, reset, { passive: true }));
    return () => { clearTimeout(timer); evs.forEach(e => window.removeEventListener(e, reset)); };
  }, [minutes, onLock]);
}

export function NotesApp({ vaultKey, onLock }: { vaultKey: CryptoKey; onLock: () => void }) {
  const t = useT();
  const { autoLockMinutes } = useSettings();
  const [notes, setNotes] = useState<Note[]>([]);
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');
  const [editing, setEditing] = useState<Note | 'new' | null>(null);
  const [dialog, setDialog] = useState<'export' | 'import' | null>(null);
  useAutoLock(autoLockMinutes, onLock);

  const reload = () => loadNotes(vaultKey).then(setNotes).catch(() => toast.error(t('Some notes could not be decrypted.', 'برخی یادداشت‌ها رمزگشایی نشدند.')));
  useEffect(() => { reload(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [vaultKey]);

  const categories = useMemo(() => [...new Set(notes.map(n => n.category).filter(Boolean))].sort(), [notes]);
  const filtered = notes.filter(n => (!cat || n.category === cat) && (!q || (n.title + ' ' + n.tags.join(' ')).toLowerCase().includes(q.toLowerCase())));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-0 flex-1 basis-60">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={e => setQ(e.target.value)} placeholder={t('Search titles and tags', 'جستجو در عنوان‌ها و برچسب‌ها')} className="ps-9" />
        </div>
        <Button onClick={() => setEditing('new')}><Plus className="h-4 w-4" />{t('New note', 'یادداشت جدید')}</Button>
        <Button variant="outline" size="icon" onClick={() => setDialog('export')} title={t('Export', 'خروجی')} aria-label={t('Export', 'خروجی')} disabled={!notes.length}><FileDown className="h-4 w-4" /></Button>
        <Button variant="outline" size="icon" onClick={() => setDialog('import')} title={t('Import', 'ورود')} aria-label={t('Import', 'ورود')}><FileUp className="h-4 w-4" /></Button>
        <Button variant="secondary" onClick={onLock}><Lock className="h-4 w-4" />{t('Lock', 'قفل')}</Button>
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        {autoLockMinutes > 0 && <span className="me-2 flex items-center gap-1 text-xs text-muted-foreground"><Timer className="h-3.5 w-3.5" />{t(`Auto-locks after ${autoLockMinutes} min idle`, `قفل خودکار پس از ${autoLockMinutes} دقیقه بی‌فعالیتی`)}</span>}
        {categories.length > 0 && ['', ...categories].map(c => (
          <button key={c || 'all'} onClick={() => setCat(c)} className={cn('rounded-full border px-3 py-1 text-xs', cat === c ? 'border-primary bg-primary/10 text-foreground' : 'border-border text-muted-foreground hover:text-foreground')}>
            {c || t('All', 'همه')}
          </button>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
        <div className="space-y-2">
          {filtered.length === 0 && <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">{notes.length ? t('No matching notes', 'یادداشتی یافت نشد') : t('No notes yet', 'هنوز یادداشتی نیست')}</p>}
          {filtered.map(n => (
            <button key={n.id} onClick={() => setEditing(n)} className={cn('w-full rounded-xl border p-3 text-start transition-colors', editing !== 'new' && editing?.id === n.id ? 'border-primary bg-primary/5' : 'border-border bg-card hover:bg-muted/40')}>
              <div className="truncate text-sm font-semibold" dir="auto">{n.title || t('Untitled', 'بدون عنوان')}</div>
              <div className="mt-0.5 line-clamp-2 text-xs text-muted-foreground" dir="auto">{n.body}</div>
              <div className="mt-2 flex flex-wrap items-center gap-1">
                {n.category && <Badge variant="secondary" className="h-5 text-[10px]">{n.category}</Badge>}
                {n.tags.slice(0, 3).map(tg => <Badge key={tg} variant="outline" className="h-5 text-[10px]">#{tg}</Badge>)}
                <span className="ms-auto text-[10px] text-muted-foreground">{new Date(n.updated).toLocaleDateString()}</span>
              </div>
            </button>
          ))}
        </div>
        {editing ? (
          <NoteEditor key={editing === 'new' ? 'new' : editing.id} vaultKey={vaultKey} note={editing === 'new' ? null : editing} categories={categories}
            onSaved={n => { setEditing(n); reload(); }} onDeleted={() => { setEditing(null); reload(); }} onClose={() => setEditing(null)} />
        ) : (
          <Panel className="hidden lg:block"><EmptyState icon={NotebookPen} title={t('Select or create a note', 'یادداشتی انتخاب یا ایجاد کنید')} desc={t('Each save is encrypted with a fresh IV before it touches storage.', 'هر ذخیره پیش از نوشتن در حافظه با IV تازه رمزنگاری می‌شود.')} /></Panel>
        )}
      </div>
      <NotesExport open={dialog === 'export'} onOpenChange={o => setDialog(o ? 'export' : null)} notes={notes} />
      <NotesImport open={dialog === 'import'} onOpenChange={o => setDialog(o ? 'import' : null)} vaultKey={vaultKey} onImported={reload} />
    </div>
  );
}
