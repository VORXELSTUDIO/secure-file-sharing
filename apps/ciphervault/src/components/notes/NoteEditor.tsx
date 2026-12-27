import { Save, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@project/components/ui/button';
import { Input } from '@project/components/ui/input';
import { Label } from '@project/components/ui/label';
import { Textarea } from '@project/components/ui/textarea';
import { deleteNote, saveNote, type Note } from '../../lib/notesVault';
import { useT } from '../../lib/i18n';
import { ConfirmDialog, Panel } from '../kit';

export function NoteEditor({ vaultKey, note, categories, onSaved, onDeleted, onClose }: {
  vaultKey: CryptoKey;
  note: Note | null;
  categories: string[];
  onSaved: (n: Note) => void;
  onDeleted: () => void;
  onClose: () => void;
}) {
  const t = useT();
  const [title, setTitle] = useState(note?.title ?? '');
  const [body, setBody] = useState(note?.body ?? '');
  const [category, setCategory] = useState(note?.category ?? '');
  const [tags, setTags] = useState(note?.tags.join(', ') ?? '');
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);

  const save = async () => {
    if (!title.trim() && !body.trim()) return toast.error(t('Write a title or some text first.', 'ابتدا عنوان یا متنی بنویسید.'));
    setBusy(true);
    try {
      const n = await saveNote(vaultKey, { title: title.trim(), body, category: category.trim(), tags: tags.split(',').map(s => s.trim().replace(/^#/, '')).filter(Boolean) }, note?.id);
      toast.success(t('Encrypted and saved', 'رمزنگاری و ذخیره شد'));
      onSaved(n);
    } finally { setBusy(false); }
  };

  return (
    <Panel>
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <Input value={title} onChange={e => setTitle(e.target.value)} placeholder={t('Title', 'عنوان')} className="text-base font-semibold" dir="auto" />
          <Button variant="ghost" size="icon" onClick={onClose} aria-label={t('Close', 'بستن')}><X className="h-4 w-4" /></Button>
        </div>
        <Textarea value={body} onChange={e => setBody(e.target.value)} rows={14} dir="auto" placeholder={t('Write your note...', 'یادداشت خود را بنویسید...')} className="min-h-[280px]" />
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="note-cat">{t('Category', 'دسته')}</Label>
            <Input id="note-cat" list="note-cats" value={category} onChange={e => setCategory(e.target.value)} placeholder={t('e.g. Vendors', 'مثلاً تأمین‌کنندگان')} dir="auto" />
            <datalist id="note-cats">{categories.map(c => <option key={c} value={c} />)}</datalist>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="note-tags">{t('Tags (comma separated)', 'برچسب‌ها (با کاما جدا کنید)')}</Label>
            <Input id="note-tags" value={tags} onChange={e => setTags(e.target.value)} placeholder="access, wifi" dir="auto" />
          </div>
        </div>
        <div className="flex flex-wrap justify-between gap-2 pt-1">
          {note ? <Button variant="ghost" className="text-destructive hover:text-destructive" onClick={() => setConfirm(true)}><Trash2 className="h-4 w-4" />{t('Delete', 'حذف')}</Button> : <span />}
          <Button onClick={save} disabled={busy}><Save className="h-4 w-4" />{t('Encrypt & save', 'رمزنگاری و ذخیره')}</Button>
        </div>
      </div>
      <ConfirmDialog open={confirm} onOpenChange={setConfirm} title={t('Delete this note?', 'این یادداشت حذف شود؟')} desc={t('The encrypted note will be permanently removed from this browser.', 'یادداشت رمزنگاری‌شده برای همیشه از این مرورگر حذف می‌شود.')} confirmLabel={t('Delete', 'حذف')} onConfirm={async () => { if (note) { await deleteNote(note.id); toast.success(t('Note deleted', 'یادداشت حذف شد')); onDeleted(); } }} />
    </Panel>
  );
}
