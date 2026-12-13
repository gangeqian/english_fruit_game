/**
 * 录音/自定义音频的 Blob 存储：优先 IndexedDB，避免大段 Base64 进入 LocalStorage。
 * IndexedDB 不可用时给出清晰提示，并由上层降级（禁用录音功能但保留其它玩法）。
 */

const DB_NAME = 'english-storybook-audio'
const STORE = 'blobs'
const DB_VERSION = 1

let dbPromise: Promise<IDBDatabase> | null = null

export function isIdbAvailable(): boolean {
  return typeof indexedDB !== 'undefined'
}

function openDb(): Promise<IDBDatabase> {
  if (!isIdbAvailable()) return Promise.reject(new Error('当前浏览器不支持本地录音存储（IndexedDB 不可用）'))
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      try {
        const req = indexedDB.open(DB_NAME, DB_VERSION)
        req.onupgradeneeded = () => {
          const db = req.result
          if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE)
        }
        req.onsuccess = () => resolve(req.result)
        req.onerror = () => reject(req.error ?? new Error('打开本地录音存储失败'))
        req.onblocked = () => reject(new Error('本地录音存储被其它页面占用，请关闭其它标签页后重试'))
      } catch (e) {
        reject(e)
      }
    })
  }
  return dbPromise
}

function tx<T>(mode: IDBTransactionMode, fn: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return openDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        try {
          const t = db.transaction(STORE, mode)
          const req = fn(t.objectStore(STORE))
          req.onsuccess = () => resolve(req.result)
          req.onerror = () => reject(req.error ?? new Error('本地录音存储操作失败'))
        } catch (e) {
          reject(e)
        }
      }),
  )
}

export function saveBlob(key: string, blob: Blob): Promise<void> {
  return tx('readwrite', (s) => s.put(blob, key)).then(() => undefined)
}

export function getBlob(key: string): Promise<Blob | null> {
  return tx<Blob | undefined>('readonly', (s) => s.get(key)).then((b) => b ?? null)
}

export function deleteBlob(key: string): Promise<void> {
  return tx('readwrite', (s) => s.delete(key)).then(() => undefined)
}

/** 列出所有已存的 key（家长中心导出清单用） */
export function listBlobKeys(): Promise<string[]> {
  return tx<IDBValidKey[]>('readonly', (s) => s.getAllKeys()).then((keys) => keys.map(String))
}
