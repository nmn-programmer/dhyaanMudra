/**
 * Dhyaan Mudra IndexedDB Engine (Guest / Offline Mode)
 * Provides non-volatile offline storage exceeding localStorage limits,
 * including breath-hold respiratory records and calibration profiles.
 */

import {
  AppSettings,
  BreathHoldRecord,
  BreathworkPlaylist,
  LungProfile,
  SessionRecord,
  Technique,
  UserStats,
} from '../types/breathwork';

const DB_NAME = 'aetheria_guest_db';
const DB_VERSION = 3;

export const STORES = {
  SETTINGS: 'settings',
  HISTORY: 'history',
  CUSTOM_TECHNIQUES: 'customTechniques',
  CUSTOM_PLAYLISTS: 'customPlaylists',
  STATS: 'stats',
  BREATH_HOLD_TESTS: 'breathHoldTests',
  SYNC_OUTBOX: 'syncOutbox',
} as const;

export type OutboxOperation =
  | 'session'
  | 'sessionCheckIn'
  | 'settings'
  | 'lungProfile'
  | 'breathHold'
  | 'deleteBreathHold'
  | 'customTechnique'
  | 'deleteCustomTechnique'
  | 'customPlaylist'
  | 'deleteCustomPlaylist';

export interface SyncOutboxItem {
  id: string;
  uid: string;
  operation: OutboxOperation;
  payload: unknown;
  createdAt: number;
}

type StoreName = typeof STORES[keyof typeof STORES];

let dbPromise: Promise<IDBDatabase> | null = null;

function isIdbSupported(): boolean {
  return typeof window !== 'undefined' && Boolean(window.indexedDB);
}

function getDB(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    if (!isIdbSupported()) {
      reject(new Error('IndexedDB not supported in this environment'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;

      if (!db.objectStoreNames.contains(STORES.SETTINGS)) {
        db.createObjectStore(STORES.SETTINGS);
      }
      if (!db.objectStoreNames.contains(STORES.HISTORY)) {
        db.createObjectStore(STORES.HISTORY, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.CUSTOM_TECHNIQUES)) {
        db.createObjectStore(STORES.CUSTOM_TECHNIQUES, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.CUSTOM_PLAYLISTS)) {
        db.createObjectStore(STORES.CUSTOM_PLAYLISTS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.STATS)) {
        db.createObjectStore(STORES.STATS);
      }
      if (!db.objectStoreNames.contains(STORES.BREATH_HOLD_TESTS)) {
        db.createObjectStore(STORES.BREATH_HOLD_TESTS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.SYNC_OUTBOX)) {
        db.createObjectStore(STORES.SYNC_OUTBOX, { keyPath: 'id' });
      }
    };

    request.onsuccess = () => {
      resolve(request.result);
    };

    request.onerror = () => {
      reject(request.error);
    };
  });

  return dbPromise;
}

export async function getIdbItem<T>(storeName: StoreName, key: IDBValidKey): Promise<T | null> {
  if (!isIdbSupported()) return null;
  try {
    const db = await getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const req = store.get(key);

      req.onsuccess = () => resolve(req.result !== undefined ? req.result : null);
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn(`IndexedDB read error for ${storeName}/${String(key)}:`, err);
    return null;
  }
}

export async function setIdbItem<T>(storeName: StoreName, key: IDBValidKey | null, value: T): Promise<void> {
  if (!isIdbSupported()) return;
  try {
    const db = await getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      const req = key !== null ? store.put(value, key) : store.put(value);

      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn(`IndexedDB write error for ${storeName}:`, err);
  }
}

export async function getAllIdbItems<T>(storeName: StoreName): Promise<T[]> {
  if (!isIdbSupported()) return [];
  try {
    const db = await getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const req = store.getAll();

      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn(`IndexedDB getAll error for ${storeName}:`, err);
    return [];
  }
}

export async function deleteIdbItem(storeName: StoreName, key: IDBValidKey): Promise<void> {
  if (!isIdbSupported()) return;
  try {
    const db = await getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      const req = store.delete(key);

      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn(`IndexedDB delete error for ${storeName}/${String(key)}:`, err);
  }
}

export async function clearIdbStore(storeName: StoreName): Promise<void> {
  if (!isIdbSupported()) return;
  try {
    const db = await getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      const req = store.clear();

      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn(`IndexedDB clear error for ${storeName}:`, err);
  }
}

export async function deleteIdbBreathHoldRecord(id: string): Promise<void> {
  await deleteIdbItem(STORES.BREATH_HOLD_TESTS, id);
}

export async function replaceIdbBreathHoldRecords(records: BreathHoldRecord[]): Promise<void> {
  if (!isIdbSupported()) return;
  try {
    const db = await getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.BREATH_HOLD_TESTS, 'readwrite');
      const store = tx.objectStore(STORES.BREATH_HOLD_TESTS);
      store.clear();
      records.forEach(rec => {
        store.put(rec);
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    console.warn('IndexedDB replace breath-hold tests error:', err);
  }
}

/**
 * Clears every guest IndexedDB object store during a full sanctuary wipe.
 */
export async function clearAllIdbStores(): Promise<void> {
  await Promise.all([
    clearIdbStore(STORES.SETTINGS),
    clearIdbStore(STORES.HISTORY),
    clearIdbStore(STORES.CUSTOM_TECHNIQUES),
    clearIdbStore(STORES.CUSTOM_PLAYLISTS),
    clearIdbStore(STORES.STATS),
    clearIdbStore(STORES.BREATH_HOLD_TESTS),
    clearIdbStore(STORES.SYNC_OUTBOX),
  ]);
}

export async function enqueueSyncItem(item: SyncOutboxItem): Promise<void> {
  await setIdbItem(STORES.SYNC_OUTBOX, null, item);
}

export async function getPendingSyncItems(uid: string): Promise<SyncOutboxItem[]> {
  const all = await getAllIdbItems<SyncOutboxItem>(STORES.SYNC_OUTBOX);
  return all
    .filter(item => item && item.uid === uid)
    .sort((a, b) => a.createdAt - b.createdAt);
}

export async function removeSyncItem(id: string): Promise<void> {
  await deleteIdbItem(STORES.SYNC_OUTBOX, id);
}

/**
 * Dumps all guest data for cloud migration
 */
export async function dumpGuestData(): Promise<{
  settings: AppSettings | null;
  history: SessionRecord[];
  customTechniques: Technique[];
  customPlaylists: BreathworkPlaylist[];
  stats: UserStats | null;
  lungProfile: LungProfile | null;
  breathHoldTests: BreathHoldRecord[];
} | null> {
  try {
    const [settings, history, customTechniques, customPlaylists, stats, lungProfile, breathHoldTests] = await Promise.all([
      getIdbItem<AppSettings>(STORES.SETTINGS, 'current'),
      getAllIdbItems<SessionRecord>(STORES.HISTORY),
      getAllIdbItems<Technique>(STORES.CUSTOM_TECHNIQUES),
      getAllIdbItems<BreathworkPlaylist>(STORES.CUSTOM_PLAYLISTS),
      getIdbItem<UserStats>(STORES.STATS, 'summary'),
      getIdbItem<LungProfile>(STORES.SETTINGS, 'lung_profile'),
      getAllIdbItems<BreathHoldRecord>(STORES.BREATH_HOLD_TESTS),
    ]);

    return {
      settings,
      history,
      customTechniques,
      customPlaylists,
      stats,
      lungProfile,
      breathHoldTests,
    };
  } catch (err) {
    console.warn('Error dumping guest data from IndexedDB:', err);
    return null;
  }
}
