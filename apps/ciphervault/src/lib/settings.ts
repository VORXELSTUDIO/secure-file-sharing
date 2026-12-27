import { useSyncExternalStore } from 'react';
import { DEFAULT_ITERATIONS } from './crypto/primitives';

// Only non-secret preferences live in localStorage. Never passwords or keys.
export type Settings = {
  theme: 'dark' | 'light';
  lang: 'en' | 'fa';
  historyEnabled: boolean;
  iterations: number;
  autoLockMinutes: number; // 0 = off
  clipboardClearSeconds: number; // 0 = off
};

const KEY = 'cv-settings';
const DEFAULTS: Settings = {
  theme: 'dark',
  lang: 'en',
  historyEnabled: true,
  iterations: DEFAULT_ITERATIONS,
  autoLockMinutes: 5,
  clipboardClearSeconds: 60,
};

let cache: Settings | null = null;
const listeners = new Set<() => void>();

export function getSettings(): Settings {
  if (cache) return cache;
  if (typeof window === 'undefined') return DEFAULTS;
  try {
    cache = { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || '{}') };
  } catch {
    cache = DEFAULTS;
  }
  return cache!;
}

export function setSettings(patch: Partial<Settings>) {
  cache = { ...getSettings(), ...patch };
  localStorage.setItem(KEY, JSON.stringify(cache));
  applyDocument(cache);
  listeners.forEach(l => l());
}

export function applyDocument(s: Settings) {
  const el = document.documentElement;
  el.classList.toggle('dark', s.theme === 'dark');
  el.lang = s.lang;
  el.dir = s.lang === 'fa' ? 'rtl' : 'ltr';
}

export function useSettings(): Settings {
  return useSyncExternalStore(
    l => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    getSettings,
    () => DEFAULTS,
  );
}

export const THEME_BOOT_SCRIPT = `try{var s=JSON.parse(localStorage.getItem('${KEY}')||'{}');var d=document.documentElement;if(s.theme!=='light')d.classList.add('dark');if(s.lang==='fa'){d.lang='fa';d.dir='rtl'}}catch(e){document.documentElement.classList.add('dark')}`;
