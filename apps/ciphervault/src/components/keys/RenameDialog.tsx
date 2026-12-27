import { useState } from 'react';
import { Button } from '@project/components/ui/button';
import { Input } from '@project/components/ui/input';
import { Label } from '@project/components/ui/label';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@project/components/ui/dialog';
import { useT } from '../../lib/i18n';

export function RenameDialog({ open, onOpenChange, label, tags, onSave, showTags = true }: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  label: string;
  tags?: string[];
  onSave: (label: string, tags: string[]) => void;
  showTags?: boolean;
}) {
  const t = useT();
  const [l, setL] = useState(label);
  const [tg, setTg] = useState((tags ?? []).join(', '));
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader><DialogTitle>{t('Rename & label', 'تغییر نام و برچسب')}</DialogTitle></DialogHeader>
        <form
          className="space-y-3"
          onSubmit={e => {
            e.preventDefault();
            if (!l.trim()) return;
            onSave(l.trim(), tg.split(',').map(s => s.trim()).filter(Boolean));
            onOpenChange(false);
          }}
        >
          <div className="space-y-1.5"><Label htmlFor="rn-label">{t('Name', 'نام')}</Label><Input id="rn-label" value={l} onChange={e => setL(e.target.value)} dir="auto" maxLength={60} autoFocus /></div>
          {showTags && <div className="space-y-1.5"><Label htmlFor="rn-tags">{t('Labels (comma separated)', 'برچسب‌ها (با کاما)')}</Label><Input id="rn-tags" value={tg} onChange={e => setTg(e.target.value)} dir="auto" /></div>}
          <DialogFooter><Button type="submit" disabled={!l.trim()}>{t('Save', 'ذخیره')}</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
