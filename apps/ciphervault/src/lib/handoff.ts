// In-memory handoff between pages (e.g. "Show as QR"). Never persisted.
let pending: { qrPayload?: string; decryptFile?: File } = {};

export function handoff(p: typeof pending) {
  pending = { ...pending, ...p };
}

export function take<K extends keyof typeof pending>(k: K): (typeof pending)[K] {
  const v = pending[k];
  delete pending[k];
  return v;
}
