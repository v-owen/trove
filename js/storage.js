import * as browser from './db.js';

const storagePath = '/api/storage';
let modePromise;

async function request(path, options) {
  const response = await fetch(storagePath + path, options);
  if (!response.ok) {
    const details = await response.json().catch(() => ({}));
    const error = new Error(details.error || `Storage request failed (${response.status}).`);
    error.status = response.status;
    throw error;
  }
  return response;
}

export function storageMode() {
  if (!modePromise) {
    modePromise = request('').then(async (response) => {
      const { mode } = await response.json();
      if (!['browser', 'postgres'].includes(mode)) throw new Error('Unknown catalogue storage mode.');
      return mode;
    }).catch((error) => {
      // A Trove server started before the storage endpoint supports IndexedDB.
      if (error.status === 404 && error.message === 'Unknown API route.') return 'browser';
      modePromise = null;
      throw error;
    });
  }
  return modePromise;
}

function upload(path, method, item, world, blob) {
  const file = blob ? { size: blob.size, mime: blob.type } : null;
  const metadata = new Blob([JSON.stringify({ item, world, file })]);
  const header = new DataView(new ArrayBuffer(4));
  header.setUint32(0, metadata.size);
  const body = new Blob(blob ? [header.buffer, metadata, blob] : [header.buffer, metadata], { type: 'application/octet-stream' });
  return request(path, { method, body });
}

function itemPath(id) {
  return `/items/${encodeURIComponent(id)}`;
}

const postgres = {
  getAllItems: async () => (await request('/items')).json(),
  getJourneys: async () => (await request('/journeys')).json(),
  async fileNewItem(item, { world, blob } = {}) {
    const response = await upload('/items', 'POST', item, world, blob);
    return (await response.json()).steps;
  },
  async putItem(item) {
    await upload(itemPath(item.id), 'PUT', item);
    return item;
  },
  async getBlob(id) {
    try {
      const response = await request(itemPath(id) + '/blob');
      const blob = await response.blob();
      return blob.slice(0, blob.size, response.headers.get('X-Trove-File-Type') || '');
    } catch (error) {
      if (error.status !== 404) throw error;
      return undefined;
    }
  },
  async deleteItem(id) {
    await request(itemPath(id), { method: 'DELETE' });
  },
  async clearAll() {
    await request('/items', { method: 'DELETE' });
  },
};

const select = (method) => async (...args) => {
  const driver = await storageMode() === 'postgres' ? postgres : browser;
  return driver[method](...args);
};

export const getAllItems = select('getAllItems');
export const getJourneys = select('getJourneys');
export const fileNewItem = select('fileNewItem');
export const putItem = select('putItem');
export const getBlob = select('getBlob');
export const deleteItem = select('deleteItem');
export const clearAll = select('clearAll');
