import { createFileRoute } from '@tanstack/react-router';
import { Info, ShieldCheck } from 'lucide-react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@project/components/ui/accordion';
import { useT } from '../lib/i18n';
import { Notice, PageHeader, Panel } from '../components/kit';

export const Route = createFileRoute('/security')({
  head: () => ({ meta: [{ title: 'About & Security - CipherVault' }] }),
  component: SecurityPage,
});

type Section = { id: string; en: [string, string]; fa: [string, string] };

const SECTIONS: Section[] = [
  { id: 'how', en: ['How encryption works here', 'When you encrypt, CipherVault creates a fresh 256-bit key (from your password, a random key, or a random content key for multi-recipient), then encrypts your data in 1 MB chunks with AES-256-GCM. Every chunk has a unique 96-bit IV built from a random per-package prefix and the chunk number. The non-secret header (format version, algorithm, salt, iterations, recipients) is authenticated with every chunk, so changing, reordering or truncating anything makes decryption fail.'], fa: ['رمزنگاری اینجا چگونه کار می‌کند', 'هنگام رمزنگاری، CipherVault یک کلید ۲۵۶ بیتی تازه (از رمز شما، کلید تصادفی یا کلید محتوای تصادفی برای چند گیرنده) می‌سازد و داده را در قطعات ۱ مگابایتی با AES-256-GCM رمزنگاری می‌کند. هر قطعه یک IV یکتای ۹۶ بیتی دارد که از پیشوند تصادفی بسته و شماره قطعه ساخته می‌شود. سرآیند غیرمحرمانه (نسخه، الگوریتم، نمک، تکرار، گیرندگان) با هر قطعه احراز می‌شود، پس هر تغییر، جابه‌جایی یا کوتاه کردن، رمزگشایی را ناموفق می‌کند.'] },
  { id: 'gcm', en: ['What AES-GCM does', 'AES-GCM is an authenticated encryption mode standardized by NIST. It provides confidentiality (nobody without the key can read the data) and integrity (any modification is detected through a 128-bit authentication tag). CipherVault uses the browser\u2019s built-in Web Crypto implementation; no custom cryptography is used.'], fa: ['AES-GCM چه می‌کند', 'AES-GCM یک حالت رمزنگاری احرازشده استاندارد NIST است. محرمانگی (بدون کلید کسی داده را نمی‌خواند) و یکپارچگی (هر تغییری با برچسب احراز ۱۲۸ بیتی شناسایی می‌شود) را فراهم می‌کند. CipherVault از پیاده‌سازی داخلی Web Crypto مرورگر استفاده می‌کند و هیچ رمزنگاری سفارشی ندارد.'] },
  { id: 'pbkdf', en: ['Password-based encryption', 'Passwords are turned into keys with PBKDF2-HMAC-SHA256, a unique 128-bit random salt per package and 600,000 iterations by default. The salt and iteration count are stored in the package so it can be opened later; the password itself is never stored, logged or placed in a URL.'], fa: ['رمزنگاری مبتنی بر رمز عبور', 'رمز عبور با PBKDF2-HMAC-SHA256، نمک تصادفی ۱۲۸ بیتی یکتا برای هر بسته و به‌طور پیش‌فرض ۶۰۰٬۰۰۰ تکرار به کلید تبدیل می‌شود. نمک و تعداد تکرار در بسته ذخیره می‌شوند؛ خود رمز هرگز ذخیره، ثبت یا در پیوند قرار داده نمی‌شود.'] },
  { id: 'strong', en: ['Why strong passwords matter', 'Anyone who obtains an encrypted package can try passwords offline as fast as their hardware allows. PBKDF2 slows each guess, but a short or common password can still be found. Use the generator, or 16+ random characters, or a random key instead of a password.'], fa: ['چرا رمز قوی مهم است', 'هر کس بسته رمزنگاری‌شده را به دست آورد می‌تواند به‌صورت آفلاین با حداکثر سرعت سخت‌افزارش رمزها را امتحان کند. PBKDF2 هر حدس را کند می‌کند، اما رمز کوتاه یا رایج همچنان پیدا می‌شود. از سازنده رمز، ۱۶ نویسه تصادفی یا کلید تصادفی استفاده کنید.'] },
  { id: 'keys', en: ['Key management', 'Multi-recipient packages use hybrid encryption: one random AES-256 content key encrypts the data, and that key is wrapped separately for every recipient with RSA-OAEP (3072-bit, SHA-256). Private keys stay in this browser\u2019s IndexedDB and are only exported inside password-encrypted backups. Verify public key fingerprints with their owners through a trusted channel.'], fa: ['مدیریت کلید', 'بسته‌های چند گیرنده از رمزنگاری ترکیبی استفاده می‌کنند: یک کلید محتوای تصادفی AES-256 داده را رمز می‌کند و آن کلید برای هر گیرنده جداگانه با RSA-OAEP (۳۰۷۲ بیت، SHA-256) بسته‌بندی می‌شود. کلیدهای خصوصی در IndexedDB همین مرورگر می‌مانند و فقط درون پشتیبان رمزنگاری‌شده صادر می‌شوند. اثرانگشت کلیدهای عمومی را از کانالی مطمئن با مالکشان تطبیق دهید.'] },
  { id: 'backup', en: ['Back up your keys', 'There is no account and no recovery service. If you lose a password, a random key or a private key, data encrypted with it cannot be recovered by anyone. Keep encrypted backups of your keys in a safe place, separate from the data.'], fa: ['از کلیدها پشتیبان بگیرید', 'هیچ حساب کاربری یا سرویس بازیابی وجود ندارد. اگر رمز، کلید تصادفی یا کلید خصوصی را گم کنید، داده رمزنگاری‌شده با آن توسط هیچ‌کس قابل بازیابی نیست. پشتیبان رمزنگاری‌شده کلیدها را جدا از داده در جای امنی نگه دارید.'] },
  { id: 'separate', en: ['Share keys separately', 'An encrypted file and its password sent in the same email or chat protect nothing if that channel is compromised. Send the package one way (email, file share) and the password or key another way (phone call, in person, a different messenger).'], fa: ['کلیدها را جداگانه به اشتراک بگذارید', 'ارسال فایل رمزنگاری‌شده و رمز آن در یک ایمیل یا گفتگو، در صورت نفوذ به آن کانال، هیچ حفاظتی ندارد. بسته را از یک راه و رمز یا کلید را از راهی دیگر (تماس تلفنی، حضوری، پیام‌رسان دیگر) بفرستید.'] },
  { id: 'can', en: ['What this app can and cannot protect', 'It protects the confidentiality and integrity of data at rest and in transit once encrypted. It cannot protect data on a compromised device, data after the recipient decrypts it, metadata such as file size and who you sent it to, or content from screenshots. Expiry is enforced by the app, not by remote deletion.'], fa: ['این برنامه از چه چیزی محافظت می‌کند و از چه چیزی نه', 'از محرمانگی و یکپارچگی داده پس از رمزنگاری در ذخیره و انتقال محافظت می‌کند. از داده روی دستگاه آلوده، داده پس از رمزگشایی توسط گیرنده، فراداده‌هایی مانند حجم فایل و گیرنده، یا اسکرین‌شات محافظت نمی‌کند. انقضا توسط برنامه اعمال می‌شود، نه با حذف از راه دور.'] },
  { id: 'device', en: ['Compromised devices & malicious extensions', 'Malware, keyloggers or a browser extension with access to this page can read what you type and what is decrypted on screen. Use a trusted, updated device and consider a browser profile without extensions for sensitive work.'], fa: ['دستگاه آلوده و افزونه‌های مخرب', 'بدافزار، کی‌لاگر یا افزونه مرورگری که به این صفحه دسترسی دارد می‌تواند آنچه تایپ می‌کنید و آنچه رمزگشایی می‌شود را بخواند. از دستگاه مطمئن و به‌روز استفاده کنید و برای کارهای حساس پروفایل مرورگر بدون افزونه را در نظر بگیرید.'] },
  { id: 'hosting', en: ['Hosting & modified JavaScript', 'Browser-based cryptography trusts the code that the server delivers. If the hosting were compromised, modified JavaScript could leak secrets. Only use CipherVault from its official address over HTTPS. The pages are served by the app host and fonts load from Google Fonts; neither receives your content, passwords or keys.'], fa: ['میزبانی و JavaScript دستکاری‌شده', 'رمزنگاری مبتنی بر مرورگر به کدی که سرور ارائه می‌دهد اعتماد می‌کند. اگر میزبانی آلوده شود، JavaScript دستکاری‌شده می‌تواند اسرار را افشا کند. فقط از نشانی رسمی و HTTPS استفاده کنید. صفحات از میزبان برنامه و فونت‌ها از Google Fonts بارگذاری می‌شوند؛ هیچ‌کدام محتوا، رمز یا کلید شما را دریافت نمی‌کنند.'] },
  { id: 'limits', en: ['Limits of browser-based security', 'Browsers cannot reliably wipe memory, so decrypted data may stay in RAM until the tab is closed. Very large files are limited by available memory. Clipboard contents can be read by other apps. For the highest-risk scenarios, use audited native tools.'], fa: ['محدودیت‌های امنیت مبتنی بر مرورگر', 'مرورگرها نمی‌توانند حافظه را به‌طور قطعی پاک کنند، پس داده رمزگشایی‌شده ممکن است تا بستن زبانه در RAM بماند. فایل‌های بسیار بزرگ به حافظه موجود محدودند. محتوای کلیپ‌بورد توسط برنامه‌های دیگر قابل خواندن است. برای پرخطرترین سناریوها از ابزارهای بومی بازرسی‌شده استفاده کنید.'] },
];

function SecurityPage() {
  const t = useT();
  return (
    <>
      <PageHeader icon={Info} title={t('About & Security', 'درباره و امنیت')} desc={t('What CipherVault does, how it does it, and where its protection ends.', 'CipherVault چه می‌کند، چگونه، و حفاظتش کجا تمام می‌شود.')} />
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex gap-4 rounded-2xl border border-primary/30 bg-primary/5 p-5">
          <ShieldCheck className="mt-0.5 h-6 w-6 shrink-0 text-primary" />
          <p className="text-[15px] font-medium leading-relaxed">
            {t('Your content is encrypted and decrypted locally in your browser. This application does not upload your plaintext messages or files to its own backend.', 'محتوای شما به‌صورت محلی در مرورگرتان رمزنگاری و رمزگشایی می‌شود. این برنامه پیام‌ها یا فایل‌های متن ساده شما را به سرور خود ارسال نمی‌کند.')}
          </p>
        </div>
        <Panel>
          <Accordion type="multiple" defaultValue={['how']}>
            {SECTIONS.map(s => {
              const [title, body] = t(s.en.join('\u0000'), s.fa.join('\u0000')).split('\u0000');
              return (
                <AccordionItem key={s.id} value={s.id}>
                  <AccordionTrigger className="text-start">{title}</AccordionTrigger>
                  <AccordionContent className="leading-relaxed text-muted-foreground">{body}</AccordionContent>
                </AccordionItem>
              );
            })}
          </Accordion>
        </Panel>
        <Panel title={t('Technical specification', 'مشخصات فنی')}>
          <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[180px_1fr]">
            {[
              [t('Cipher', 'رمز'), 'AES-256-GCM, 96-bit IV, 128-bit tag'],
              [t('Password KDF', 'استخراج کلید'), 'PBKDF2-HMAC-SHA256, 128-bit salt, 600k iterations (default)'],
              [t('Public key', 'کلید عمومی'), 'RSA-OAEP 3072, SHA-256 (hybrid)'],
              [t('Integrity', 'یکپارچگی'), 'SHA-256 (streamed, @noble/hashes)'],
              [t('Randomness', 'تصادفی'), 'crypto.getRandomValues'],
              [t('Format', 'قالب'), 'CVLT v1: magic | version | header JSON | length-prefixed GCM segments'],
              [t('Storage', 'ذخیره‌سازی'), t('IndexedDB (keys, encrypted notes, history), localStorage (preferences only)', 'IndexedDB (کلیدها، یادداشت‌های رمزی، تاریخچه)، localStorage (فقط تنظیمات)')],
              [t('Network', 'شبکه'), t('No analytics, no tracking, no API calls for any feature', 'بدون آنالیتیکس، بدون ردیابی، بدون فراخوانی API برای هیچ قابلیتی')],
            ].map(([k, v]) => (
              <div key={k} className="contents"><dt className="text-muted-foreground">{k}</dt><dd className="font-mono text-xs leading-6" dir="ltr">{v}</dd></div>
            ))}
          </dl>
        </Panel>
        <Notice tone="warn">{t('No software is unhackable. CipherVault does not make you anonymous and cannot protect against a compromised device.', 'هیچ نرم‌افزاری غیرقابل نفوذ نیست. CipherVault شما را ناشناس نمی‌کند و از دستگاه آلوده محافظت نمی‌کند.')}</Notice>
      </div>
    </>
  );
}
