/* Tiny promise wrapper around IndexedDB. */

const DB_NAME = 'trove';
const DB_VERSION = 1;

let dbPromise = null;

function request(req) {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function txDone(tx) {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

export function openDb() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('items')) {
        const store = db.createObjectStore('items', { keyPath: 'id' });
        store.createIndex('createdAt', 'createdAt');
        store.createIndex('category', 'category');
      }
      if (!db.objectStoreNames.contains('blobs')) {
        db.createObjectStore('blobs');
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

export async function getAllItems() {
  const db = await openDb();
  const tx = db.transaction('items', 'readonly');
  return request(tx.objectStore('items').getAll());
}

export async function putItem(item) {
  const db = await openDb();
  const tx = db.transaction('items', 'readwrite');
  tx.objectStore('items').put(item);
  await txDone(tx);
  return item;
}

export async function deleteItem(id) {
  const db = await openDb();
  const tx = db.transaction(['items', 'blobs'], 'readwrite');
  tx.objectStore('items').delete(id);
  tx.objectStore('blobs').delete(id);
  await txDone(tx);
}

export async function putBlob(id, blob) {
  const db = await openDb();
  const tx = db.transaction('blobs', 'readwrite');
  tx.objectStore('blobs').put(blob, id);
  await txDone(tx);
}

export async function getBlob(id) {
  const db = await openDb();
  const tx = db.transaction('blobs', 'readonly');
  return request(tx.objectStore('blobs').get(id));
}

export async function clearAll() {
  const db = await openDb();
  const tx = db.transaction(['items', 'blobs'], 'readwrite');
  tx.objectStore('items').clear();
  tx.objectStore('blobs').clear();
  await txDone(tx);
}
