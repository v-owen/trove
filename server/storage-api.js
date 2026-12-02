import { pipeline } from 'node:stream/promises';
import { WORLDS, fileMultiplier, journeyAmount } from '../js/worlds.js';

const itemPath = /^\/items\/([a-zA-Z0-9_-]{1,128})(\/blob)?$/;
const itemId = /^[a-zA-Z0-9_-]{1,128}$/;
const metaLimit = 4 * 1024 * 1024;

class StorageRequestError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// Binary uploads start with a four-byte JSON length, followed by the JSON and raw file bytes.
async function readUpload(req) {
  if (req.headers['content-type'] !== 'application/octet-stream') {
    throw new StorageRequestError(415, 'Expected a Trove storage upload.');
  }
  const input = req.iterator({ destroyOnReturn: false });
  let buffered = Buffer.alloc(0);
  async function prefix(bytes) {
    const result = Buffer.allocUnsafe(bytes);
    let written = 0;
    while (written < bytes) {
      if (!buffered.length) {
        const { done, value } = await input.next();
        if (done) throw new StorageRequestError(400, 'The storage upload ended early.');
        buffered = value;
      }
      const count = buffered.copy(result, written);
      written += count;
      buffered = buffered.subarray(count);
    }
    return result;
  }
  const length = (await prefix(4)).readUInt32BE();
  if (length === 0 || length > metaLimit) {
    throw new StorageRequestError(413, 'The item metadata exceeds the storage limit.');
  }

  let meta;
  const raw = await prefix(length);
  try { meta = JSON.parse(raw.toString('utf8')); } catch {
    throw new StorageRequestError(400, 'Invalid item metadata.');
  }
  const { item, world, file } = meta || {};
  if (!item || typeof item.id !== 'string' || !itemId.test(item.id) || !['file', 'text', 'link'].includes(item.kind)) {
    throw new StorageRequestError(400, 'Invalid catalogue item.');
  }
  if (world != null && (typeof world !== 'string' || !Object.hasOwn(WORLDS, world))) {
    throw new StorageRequestError(400, 'Unknown journey.');
  }
  if (file != null &&
      (item.kind !== 'file' || !Number.isSafeInteger(file.size) || file.size < 0 ||
       typeof file.mime !== 'string' || !/^[\x20-\x7e]{0,255}$/.test(file.mime))) {
    throw new StorageRequestError(400, 'Invalid file metadata.');
  }
  if (world) {
    const multiplier = fileMultiplier(file?.size ?? 0);
    item.journeyAward = { world, multiplier, amount: journeyAmount(world, multiplier) };
  }

  async function* body() {
    const size = file?.size ?? 0;
    let received = 0;
    for await (const chunk of leftover()) {
      received += chunk.length;
      if (received > size) throw new StorageRequestError(400, 'The file is larger than declared.');
      yield chunk;
    }
    if (received !== size) throw new StorageRequestError(400, 'The file ended early.');
  }

  async function* leftover() {
    if (buffered.length) yield buffered;
    while (true) {
      const { done, value } = await input.next();
      if (done) return;
      yield value;
    }
  }
  return { item, world, file, body: body() };
}

export function createStorageApi(store, sendJson) {
  return async (req, res, path) => {
    try {
      const method = req.method;
      if (path === '' && method === 'GET') {
        if (store) await store.ping();
        return sendJson(res, 200, { mode: store ? 'postgres' : 'browser' });
      }
      if (!store) return sendJson(res, 503, { error: 'This Trove instance stores data in the browser.' });

      if (path === '/items') {
        if (method === 'GET') return sendJson(res, 200, await store.items());
        if (method === 'POST') {
          const { item, world, file, body } = await readUpload(req);
          if (!file) await body.next();
          const steps = await store.insert(item, world, file, body);
          return sendJson(res, 201, { steps });
        }
        if (method === 'DELETE') {
          await store.clear();
          return sendJson(res, 200, {});
        }
      }
      if (path === '/journeys' && method === 'GET') return sendJson(res, 200, await store.journeys());

      const match = itemPath.exec(path);
      if (!match) return sendJson(res, 404, { error: 'Unknown storage route.' });
      const [, id, blob] = match;
      if (blob && method === 'GET') {
        const found = await store.readFile(id, async ({ mime, size }, chunks) => {
          res.writeHead(200, {
            'Content-Type': 'application/octet-stream',
            'Content-Length': size,
            'Content-Disposition': 'attachment',
            'X-Content-Type-Options': 'nosniff',
            'X-Trove-File-Type': mime,
            'Cache-Control': 'no-store',
          });
          await pipeline(chunks, res);
        });
        if (!found) sendJson(res, 404, { error: 'File data is missing.' });
        return;
      }
      if (!blob && method === 'PUT') {
        const { item, file, world, body } = await readUpload(req);
        if (item.id !== id || file || world) throw new StorageRequestError(400, 'Invalid item update.');
        await body.next();
        if (!await store.update(item)) return sendJson(res, 404, { error: 'The item has been deleted.' });
        return sendJson(res, 200, {});
      }
      if (!blob && method === 'DELETE') {
        await store.deleteItem(id);
        return sendJson(res, 200, {});
      }
      return sendJson(res, 405, { error: 'Unsupported storage request.' });
    } catch (error) {
      if (res.headersSent) {
        res.destroy();
        return;
      }
      req.resume();
      if (error instanceof StorageRequestError) return sendJson(res, error.status, { error: error.message });
      if (error.code === '23505') return sendJson(res, 409, { error: 'That item already exists.' });
      console.warn('Could not access PostgreSQL', error.code || error.name);
      return sendJson(res, 503, { error: 'The catalogue database is unavailable.' });
    }
  };
}
