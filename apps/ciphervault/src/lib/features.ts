import {
  BadgeCheck, Boxes, Contact, EyeOff, FileCheck2, FileLock2, Fingerprint, KeyRound, Lock, NotebookPen, QrCode, Share2, ShieldCheck, Unlock, Users, type LucideIcon,
} from 'lucide-react';

export type FeatureGroup = { icon: LucideIcon; en: string; fa: string; to: string; items: [string, string][] };

// Only features that are implemented in this codebase.
export const FEATURES: FeatureGroup[] = [
  { icon: Lock, en: 'Encryption', fa: 'رمزنگاری', to: '/encrypt', items: [
    ['AES-256-GCM authenticated encryption via the browser\u2019s Web Crypto API', 'رمزنگاری احرازشده AES-256-GCM با Web Crypto مرورگر'],
    ['Password (PBKDF2-SHA256, 600k iterations by default) or random 256-bit key', 'رمز عبور (PBKDF2-SHA256، پیش‌فرض ۶۰۰ هزار تکرار) یا کلید تصادفی ۲۵۶ بیتی'],
    ['Dual Lock: two independent layers, each with its own secret', 'قفل دوگانه: دو لایه مستقل، هرکدام با راز خود'],
    ['Optional self-expiry stored inside the authenticated metadata', 'انقضای اختیاری درون فراداده احرازشده'],
  ] },
  { icon: Unlock, en: 'Decryption', fa: 'رمزگشایی', to: '/decrypt', items: [
    ['Opens text, file, capsule, Dual Lock, multi-recipient and identity packages', 'باز کردن بسته‌های متن، فایل، کپسول، قفل دوگانه، چندگیرنده و هویتی'],
    ['Detects wrong keys, tampering, reordering and truncation', 'تشخیص کلید اشتباه، دستکاری، جابه‌جایی و برش'],
    ['Paste text, drop a file, scan a QR or open a decrypt link', 'جای‌گذاری متن، رها کردن فایل، اسکن QR یا پیوند رمزگشایی'],
  ] },
  { icon: Fingerprint, en: 'Identity system', fa: 'سیستم هویت', to: '/identity', items: [
    ['Random 128-bit numeric ID + RSA-OAEP 3072 key pair, generated locally', 'شناسه عددی تصادفی ۱۲۸ بیتی + جفت‌کلید RSA-OAEP 3072، ساخت محلی'],
    ['Identity fingerprint binds the ID to the public key', 'اثر انگشت هویت، شناسه را به کلید عمومی پیوند می‌دهد'],
    ['Exportable identity cards, QR sharing, encrypted backup and recovery', 'کارت هویت قابل خروجی، اشتراک QR، پشتیبان رمزنگاری‌شده و بازیابی'],
  ] },
  { icon: Contact, en: 'Contacts', fa: 'مخاطبان', to: '/identity', items: [
    ['Import identity cards by paste, file or QR scan', 'وارد کردن کارت هویت با جای‌گذاری، فایل یا اسکن QR'],
    ['Optional expected-ID check rejects swapped cards', 'بررسی اختیاری شناسه مورد انتظار، کارت جایگزین را رد می‌کند'],
    ['Fingerprint verification with verified / unverified status', 'تأیید اثر انگشت با وضعیت تأییدشده / تأییدنشده'],
  ] },
  { icon: FileLock2, en: 'File encryption', fa: 'رمزنگاری فایل', to: '/encrypt', items: [
    ['Any file type, processed in 1 MiB authenticated chunks', 'هر نوع فایل، پردازش در قطعه‌های احرازشده ۱ مگابایتی'],
    ['Real progress and cancellation; file name and type encrypted too', 'پیشرفت واقعی و لغو؛ نام و نوع فایل نیز رمزنگاری می‌شود'],
    ['Preview of decrypted images, text and PDFs in the browser', 'پیش‌نمایش تصویر، متن و PDF رمزگشایی‌شده در مرورگر'],
  ] },
  { icon: Boxes, en: 'Secure capsules', fa: 'کپسول‌های امن', to: '/capsule', items: [
    ['A message plus several attachments in one encrypted package', 'یک پیام و چند پیوست در یک بسته رمزنگاری‌شده'],
    ['Title and contents stay hidden until unlocked', 'عنوان و محتوا تا باز شدن پنهان می‌ماند'],
  ] },
  { icon: Users, en: 'Multi-recipient encryption', fa: 'رمزنگاری چندگیرنده', to: '/multi', items: [
    ['One package, many recipients, each opening with their own private key', 'یک بسته، چند گیرنده، هرکدام با کلید خصوصی خود'],
    ['Identity packages hide recipient IDs behind per-package blinded tags', 'بسته‌های هویتی شناسه گیرندگان را پشت برچسب‌های کورشده پنهان می‌کنند'],
  ] },
  { icon: QrCode, en: 'QR transfer', fa: 'انتقال QR', to: '/qr', items: [
    ['Encrypt short messages into a QR code (PNG / SVG)', 'رمزنگاری پیام‌های کوتاه در کد QR (PNG / SVG)'],
    ['Scan with the camera or from an image, then decrypt locally', 'اسکن با دوربین یا از تصویر و رمزگشایی محلی'],
  ] },
  { icon: KeyRound, en: 'Key management', fa: 'مدیریت کلید', to: '/keys', items: [
    ['Generate, label, tag and delete AES and RSA keys', 'ساخت، برچسب‌گذاری و حذف کلیدهای AES و RSA'],
    ['Password-encrypted backups of all keys and contacts', 'پشتیبان رمزنگاری‌شده همه کلیدها و مخاطبان'],
  ] },
  { icon: Share2, en: 'Secure sharing', fa: 'اشتراک امن', to: '/encrypt', items: [
    ['Download .cvlt, copy armored text, native share sheet', 'دانلود .cvlt، کپی متن رمزی، اشتراک بومی'],
    ['Decrypt links keep ciphertext after "#", never sent to a server', 'پیوندهای رمزگشایی متن رمزی را پس از «#» نگه می‌دارند و به سرور ارسال نمی‌شوند'],
  ] },
  { icon: NotebookPen, en: 'Local notes', fa: 'یادداشت‌های محلی', to: '/notes', items: [
    ['Each note encrypted before it is written to IndexedDB', 'هر یادداشت پیش از ذخیره در IndexedDB رمزنگاری می‌شود'],
    ['Vault password, auto-lock and encrypted export/import', 'رمز گاوصندوق، قفل خودکار و خروجی/ورودی رمزنگاری‌شده'],
  ] },
  { icon: FileCheck2, en: 'File integrity', fa: 'یکپارچگی فایل', to: '/integrity', items: [
    ['Streaming SHA-256 of large files', 'محاسبه جریانی SHA-256 برای فایل‌های بزرگ'],
    ['Compare against an expected hash or a second file', 'مقایسه با هش مورد انتظار یا فایل دوم'],
  ] },
  { icon: EyeOff, en: 'Privacy', fa: 'حریم خصوصی', to: '/security', items: [
    ['No account, no backend, no uploads, no analytics on your content', 'بدون حساب، بدون سرور، بدون بارگذاری، بدون ردیابی محتوا'],
    ['Optional local history that never records plaintext or secrets', 'تاریخچه محلی اختیاری بدون ثبت متن ساده یا رازها'],
  ] },
  { icon: ShieldCheck, en: 'Security', fa: 'امنیت', to: '/security', items: [
    ['Standard, vetted primitives only; no custom cryptography', 'فقط الگوریتم‌های استاندارد و بررسی‌شده؛ بدون رمزنگاری ابداعی'],
    ['Fresh keys and unique IVs per package; header authenticated as AAD', 'کلید تازه و IV یکتا برای هر بسته؛ سربرگ به‌عنوان AAD احراز می‌شود'],
    ['Built-in self-test runs real round trips in your browser', 'خودآزمایی داخلی، رفت‌وبرگشت واقعی را در مرورگر اجرا می‌کند'],
  ] },
];

export const FeatureBadgeIcon = BadgeCheck;
