// Minimal IndexedDB wrapper. All data stays in this browser profile.
const DB_NAME = 'ciphervault';
const DB_VERSION = 2;
export const STORES = ['keys', 'contacts', 'notes', 'history', 'meta', 'identity', 'idcontacts'] as const;
export type StoreName = (typeof STORES)[number];

let dbPromise: Promise<IDBDatabase> | null = null;

function open(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      for (const s of STORES) if (!req.result.objectStoreNames.contains(s)) req.result.createObjectStore(s, { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

function run<T>(store: StoreName, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest): Promise<T> {
  return open().then(
    db =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(store, mode);
        const req = fn(tx.objectStore(store));
        tx.oncomplete = () => resolve(req.result as T);
        tx.onerror = () => reject(tx.error);
      }),
  );
}

export const idb = {
  all: <T>(store: StoreName) => run<T[]>(store, 'readonly', s => s.getAll()),
  get: <T>(store: StoreName, id: string) => run<T | undefined>(store, 'readonly', s => s.get(id)),
  put: <T extends { id: string }>(store: StoreName, value: T) => run<IDBValidKey>(store, 'readwrite', s => s.put(value)),
  del: (store: StoreName, id: string) => run<undefined>(store, 'readwrite', s => s.delete(id)),
  clear: (store: StoreName) => run<undefined>(store, 'readwrite', s => s.clear()),
};

export function uid() {
  return crypto.randomUUID();
}
