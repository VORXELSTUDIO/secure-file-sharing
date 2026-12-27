import { toast } from 'sonner';
import { getSettings } from './settings';

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export function downloadText(text: string, filename: string, mime = 'text/plain') {
  downloadBlob(new Blob([text], { type: mime }), filename);
}

/** Copies text; for sensitive values, clears the clipboard after the configured delay if it still holds them. */
export async function copyText(text: string, okMessage: string, sensitive = false) {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(okMessage);
    const secs = getSettings().clipboardClearSeconds;
    if (sensitive && secs > 0) {
      setTimeout(async () => {
        try {
          if ((await navigator.clipboard.readText()) === text) await navigator.clipboard.writeText('');
        } catch {
          /* reading the clipboard may be denied; nothing else to do */
        }
      }, secs * 1000);
    }
  } catch {
    toast.error('Clipboard unavailable');
  }
}

export function safeFilename(name: string) {
  return name.replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').slice(0, 180) || 'file';
}

export function stamp() {
  return new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
}
