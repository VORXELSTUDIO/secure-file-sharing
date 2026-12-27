import {
  Boxes,
  Fingerprint,
  Sparkles,
  FileCheck2,
  History,
  Home,
  Info,
  KeyRound,
  Lock,
  NotebookPen,
  QrCode,
  Settings,
  Unlock,
  Users,
  type LucideIcon,
} from 'lucide-react';

export type NavItem = { to: string; en: string; fa: string; icon: LucideIcon; group: 'main' | 'tools' | 'vault' };

export const NAV: NavItem[] = [
  { to: '/', en: 'Home', fa: 'خانه', icon: Home, group: 'main' },
  { to: '/encrypt', en: 'Encrypt', fa: 'رمزنگاری', icon: Lock, group: 'main' },
  { to: '/decrypt', en: 'Decrypt', fa: 'رمزگشایی', icon: Unlock, group: 'main' },
  { to: '/features', en: 'Features', fa: 'قابلیت‌ها', icon: Sparkles, group: 'main' },
  { to: '/identity', en: 'Identity Encryption', fa: 'رمزنگاری هویتی', icon: Fingerprint, group: 'tools' },
  { to: '/capsule', en: 'Secure Capsule', fa: 'کپسول امن', icon: Boxes, group: 'tools' },
  { to: '/multi', en: 'Multi-Recipient', fa: 'چند گیرنده', icon: Users, group: 'tools' },
  { to: '/qr', en: 'QR Secure Transfer', fa: 'انتقال امن QR', icon: QrCode, group: 'tools' },
  { to: '/integrity', en: 'Integrity Checker', fa: 'بررسی یکپارچگی', icon: FileCheck2, group: 'tools' },
  { to: '/notes', en: 'Secure Notes', fa: 'یادداشت امن', icon: NotebookPen, group: 'vault' },
  { to: '/keys', en: 'Key Manager', fa: 'مدیریت کلید', icon: KeyRound, group: 'vault' },
  { to: '/history', en: 'Local History', fa: 'تاریخچه محلی', icon: History, group: 'vault' },
  { to: '/settings', en: 'Settings', fa: 'تنظیمات', icon: Settings, group: 'vault' },
  { to: '/security', en: 'About & Security', fa: 'درباره و امنیت', icon: Info, group: 'vault' },
];
