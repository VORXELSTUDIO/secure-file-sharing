import { useSettings } from './settings';

/** Inline bilingual strings: t('English', 'فارسی'). Keeps both languages side by side and in sync. */
export function useT() {
  const { lang } = useSettings();
  return (en: string, fa: string) => (lang === 'fa' ? fa : en);
}

export type T = ReturnType<typeof useT>;

export function errorMessage(code: string, t: T): string {
  const map: Record<string, [string, string]> = {
    AUTH_FAILED: [
      'Decryption failed: wrong password or key, or the data was modified.',
      'رمزگشایی ناموفق بود: رمز یا کلید اشتباه است یا داده تغییر کرده است.',
    ],
    NOT_A_PACKAGE: ['This is not a CipherVault encrypted package.', 'این یک بسته رمزنگاری‌شده CipherVault نیست.'],
    UNSUPPORTED_VERSION: ['This package uses an unsupported format version.', 'نسخه قالب این بسته پشتیبانی نمی‌شود.'],
    CORRUPTED: ['The package is damaged or incomplete.', 'بسته آسیب‌دیده یا ناقص است.'],
    BAD_KEY: ['That key is not a valid CipherVault key (cvk1_...).', 'این کلید یک کلید معتبر CipherVault نیست (cvk1_...).'],
    KEY_MISMATCH: ['This key does not match the one used to encrypt the package.', 'این کلید با کلید رمزنگاری بسته مطابقت ندارد.'],
    NO_MATCHING_PRIVATE_KEY: [
      'None of your private keys is a recipient of this package.',
      'هیچ‌یک از کلیدهای خصوصی شما گیرنده این بسته نیست.',
    ],
    NO_RECIPIENTS: ['Select at least one recipient.', 'حداقل یک گیرنده انتخاب کنید.'],
    EMPTY_PASSWORD: ['Enter a password.', 'رمز عبور را وارد کنید.'],
    CANCELLED: ['Operation cancelled.', 'عملیات لغو شد.'],
    EXPIRED: ['This package has expired and will not be opened.', 'این بسته منقضی شده و باز نمی‌شود.'],
    BAD_PUBLIC_KEY: ['That is not a valid CipherVault public key (CVPUB1...).', 'این یک کلید عمومی معتبر نیست (CVPUB1...).'],
    DUPLICATE_KEY: ['This public key is already saved.', 'این کلید عمومی قبلاً ذخیره شده است.'],
    WRONG_KEY_TYPE: ['This package needs a different kind of key.', 'این بسته به نوع دیگری از کلید نیاز دارد.'],
  };
  const m = map[code];
  return m ? t(m[0], m[1]) : t('Something went wrong. Please try again.', 'خطایی رخ داد. دوباره تلاش کنید.');
}
