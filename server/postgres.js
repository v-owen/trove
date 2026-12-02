import pg from 'pg';
import { stepUnits, stepsFromUnits } from '../js/worlds.js';

const CHUNK_BYTES = 1024 * 1024;

export async function openPostgres(host) {
  const pool = new pg.Pool({ host, connectionTimeoutMillis: 5000 });
  pool.on('error', (error) => console.warn('PostgreSQL connection error', error.code || error.name));

  await pool.query(`
    CREATE TABLE IF NOT EXISTS trove_items (
      id text PRIMARY KEY,
      payload json NOT NULL
    );
    CREATE TABLE IF NOT EXISTS trove_files (
      id text PRIMARY KEY REFERENCES trove_items(id) ON DELETE CASCADE,
      mime text NOT NULL,
      bytes bigint NOT NULL
    );
    CREATE TABLE IF NOT EXISTS trove_chunks (
      id text REFERENCES trove_files(id) ON DELETE CASCADE,
      position integer,
      data bytea NOT NULL,
      PRIMARY KEY (id, position)
    );
    CREATE TABLE IF NOT EXISTS trove_journeys (
      world text PRIMARY KEY,
      units bigint NOT NULL
    );
  `);

  async function transaction(work, begin = 'BEGIN') {
    const client = await pool.connect();
    try {
      await client.query(begin);
      const result = await work(client);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK').catch(() => {});
      throw error;
    } finally {
      client.release();
    }
  }

  async function writeFile(client, id, file, body) {
    await client.query('INSERT INTO trove_files (id, mime, bytes) VALUES ($1, $2, $3)', [id, file.mime, file.size]);
    const buffer = Buffer.allocUnsafe(CHUNK_BYTES);
    let used = 0;
    let position = 0;
    const insert = async () => {
      await client.query('INSERT INTO trove_chunks (id, position, data) VALUES ($1, $2, $3)', [id, position, buffer.subarray(0, used)]);
      position += 1;
      used = 0;
    };

    for await (const part of body) {
      let offset = 0;
      while (offset < part.length) {
        const copied = part.copy(buffer, used, offset);
        used += copied;
        offset += copied;
        if (used === CHUNK_BYTES) await insert();
      }
    }
    if (used) await insert();
  }

  return {
    async ping() {
      await pool.query('SELECT 1');
    },
    async items() {
      const { rows } = await pool.query('SELECT payload FROM trove_items');
      return rows.map(({ payload }) => payload);
    },
    async journeys() {
      const { rows } = await pool.query('SELECT world, units FROM trove_journeys');
      return Object.fromEntries(rows.map(({ world, units }) => [world, stepsFromUnits(Number(units))]));
    },
    async insert(item, world, file, body) {
      return transaction(async (client) => {
        await client.query('INSERT INTO trove_items (id, payload) VALUES ($1, $2)', [item.id, item]);
        if (file) await writeFile(client, item.id, file, body);
        if (!world) return 0;

        const units = stepUnits(item.journeyAward?.multiplier ?? 1);
        const { rows } = await client.query(`
          INSERT INTO trove_journeys (world, units) VALUES ($1, $2)
          ON CONFLICT (world) DO UPDATE SET units = trove_journeys.units + EXCLUDED.units
          RETURNING units
        `, [world, units]);
        return stepsFromUnits(Number(rows[0].units));
      });
    },
    async update(item) {
      const result = await pool.query('UPDATE trove_items SET payload = $2 WHERE id = $1', [item.id, item]);
      return result.rowCount > 0;
    },
    async readFile(id, send) {
      return transaction(async (client) => {
        const { rows: [file] } = await client.query('SELECT mime, bytes FROM trove_files WHERE id = $1', [id]);
        if (!file) return false;
        const size = Number(file.bytes);
        async function* chunks() {
          const count = Math.ceil(size / CHUNK_BYTES);
          for (let position = 0; position < count; position += 1) {
            const { rows: [chunk] } = await client.query(
              'SELECT data FROM trove_chunks WHERE id = $1 AND position = $2', [id, position],
            );
            if (!chunk) throw new Error('File data is incomplete');
            yield chunk.data;
          }
        }
        await send({ mime: file.mime, size }, chunks());
        return true;
      }, 'BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
    },
    async deleteItem(id) {
      await pool.query('DELETE FROM trove_items WHERE id = $1', [id]);
    },
    async clear() {
      await pool.query('DELETE FROM trove_items');
    },
  };
}
