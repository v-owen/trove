/* Tiny promise wrapper around IndexedDB. */

import { stepUnits, stepsFromUnits } from './worlds.js';

const DB_NAME = 'trove';
const DB_VERSION = 2;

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
  const pending = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    let blocked = false;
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
      if (!db.objectStoreNames.contains('journeys')) {
        db.createObjectStore('journeys', { keyPath: 'world' });
      }
    };
    req.onsuccess = () => {
      const db = req.result;
      if (blocked) {
        db.close();
        return;
      }
      db.onversionchange = () => {
        db.close();
        dbPromise = null;
      };
      resolve(db);
    };
    req.onblocked = () => {
      blocked = true;
      reject(new DOMException('Close other Trove tabs and reload to finish updating local storage.', 'BlockedError'));
    };
    req.onerror = () => reject(req.error);
  });
  dbPromise = pending;
  pending.catch(() => {
    if (dbPromise === pending) dbPromise = null;
  });
  return pending;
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

export async function fileNewItem(item, { blob, world } = {}) {
  const db = await openDb();
  const stores = ['items'];
  if (blob) stores.push('blobs');
  if (world) stores.push('journeys');
  const tx = db.transaction(stores, 'readwrite');
  const done = txDone(tx);
  tx.objectStore('items').add(item);
  if (blob) tx.objectStore('blobs').put(blob, item.id);

  let steps = 0;
  if (world) {
    const journeys = tx.objectStore('journeys');
    const previous = journeys.get(world);
    previous.onsuccess = () => {
      const accumulated = stepUnits(previous.result?.steps) + stepUnits(item.journeyAward?.multiplier ?? 1);
      steps = stepsFromUnits(accumulated);
      journeys.put({ world, steps });
    };
  }
  await done;
  return steps;
}

export async function getJourneys() {
  const db = await openDb();
  const tx = db.transaction('journeys', 'readonly');
  const journeys = await request(tx.objectStore('journeys').getAll());
  return Object.fromEntries(journeys.map(({ world, steps }) => [world, steps]));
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
