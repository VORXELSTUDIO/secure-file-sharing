import { MoreHorizontal, type LucideIcon } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Button } from '@project/components/ui/button';
import { Badge } from '@project/components/ui/badge';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@project/components/ui/dropdown-menu';
import { useT } from '../../lib/i18n';
import { ConfirmDialog } from '../kit';
import { RenameDialog } from './RenameDialog';

export type KeyAction = { label: string; icon: LucideIcon; onClick: () => void };

export function KeyItem({ icon: Icon, label, sub, tags, actions, onRename, onDelete, deleteWarning, extra }: {
  icon: LucideIcon;
  label: string;
  sub: string;
  tags?: string[];
  actions: KeyAction[];
  onRename: (label: string, tags: string[]) => void;
  onDelete: () => void;
  deleteWarning: string;
  extra?: ReactNode;
}) {
  const t = useT();
  const [rename, setRename] = useState(false);
  const [del, setDel] = useState(false);
  return (
    <div className="flex items-center gap-3 rounded-xl border border-border bg-background/40 p-3">
      <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary"><Icon className="h-4 w-4" /></div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="truncate text-sm font-semibold" dir="auto">{label}</span>
          {tags?.map(tg => <Badge key={tg} variant="outline" className="h-5 text-[10px]">{tg}</Badge>)}
        </div>
        <div className="truncate font-mono text-[11px] text-muted-foreground" dir="ltr">{sub}</div>
        {extra}
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" aria-label={t('Actions', 'عملیات')}><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {actions.map(a => <DropdownMenuItem key={a.label} onClick={a.onClick}><a.icon className="me-2 h-4 w-4" />{a.label}</DropdownMenuItem>)}
          <DropdownMenuItem onClick={() => setRename(true)}>{t('Rename & label', 'تغییر نام و برچسب')}</DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => setDel(true)}>{t('Delete', 'حذف')}</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {rename && <RenameDialog open={rename} onOpenChange={setRename} label={label} tags={tags} onSave={onRename} showTags={!!tags} />}
      <ConfirmDialog open={del} onOpenChange={setDel} title={t(`Delete "${label}"?`, `«${label}» حذف شود؟`)} desc={deleteWarning} confirmLabel={t('Delete', 'حذف')} onConfirm={onDelete} />
    </div>
  );
}
