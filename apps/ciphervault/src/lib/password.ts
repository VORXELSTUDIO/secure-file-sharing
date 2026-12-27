import { getSettings } from './settings';

const LOWER = 'abcdefghijkmnopqrstuvwxyz';
const UPPER = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const DIGITS = '23456789';
const SYMBOLS = '!@#$%^&*-_=+?';

/** Unbiased random index using rejection sampling over crypto.getRandomValues. */
function randInt(max: number) {
  const limit = Math.floor(0x100000000 / max) * max;
  const buf = new Uint32Array(1);
  do crypto.getRandomValues(buf);
  while (buf[0] >= limit);
  return buf[0] % max;
}

export function generatePassword(length = 24, symbols = true) {
  const sets = [LOWER, UPPER, DIGITS, ...(symbols ? [SYMBOLS] : [])];
  const all = sets.join('');
  const chars = sets.map(s => s[randInt(s.length)]);
  while (chars.length < length) chars.push(all[randInt(all.length)]);
  for (let i = chars.length - 1; i > 0; i--) {
    const j = randInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}

/** Rough entropy estimate from length and character classes; a guide, not a guarantee. */
export function passwordStrength(pw: string): { bits: number; score: 0 | 1 | 2 | 3 | 4 } {
  if (!pw) return { bits: 0, score: 0 };
  let pool = 0;
  if (/[a-z]/.test(pw)) pool += 26;
  if (/[A-Z]/.test(pw)) pool += 26;
  if (/[0-9]/.test(pw)) pool += 10;
  if (/[^a-zA-Z0-9]/.test(pw)) pool += 33;
  const unique = new Set(pw).size;
  let bits = Math.log2(Math.max(pool, 2)) * Math.min(pw.length, unique * 2);
  if (/^(.)\1+$/.test(pw) || /^(password|123456|qwerty)/i.test(pw)) bits = Math.min(bits, 10);
  const score = bits < 28 ? 0 : bits < 45 ? 1 : bits < 64 ? 2 : bits < 90 ? 3 : 4;
  return { bits: Math.round(bits), score };
}

export function currentIterations() {
  return getSettings().iterations;
}
