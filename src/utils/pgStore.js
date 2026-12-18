import fs from 'fs';
import path from 'path';

const TEXT_EXT_RE = /\.(json|jsonl|txt)$/i;

function isPathInside(resolved, root) {
  const fold = (s) => (process.platform === 'win32' ? s.toLowerCase() : s);
  const r = fold(path.resolve(root));
  const p = fold(path.resolve(resolved));
  return p === r || p.startsWith(r + path.sep);
}

function shouldUseSsl(connectionString) {
  const mode = String(process.env.PGSSLMODE || '').toLowerCase();
  if (mode === 'disable') return false;
  if (mode === 'require' || mode === 'verify-full' || mode === 'verify-ca') return { rejectUnauthorized: false };
  try {
    const parsed = new URL(connectionString);
    const urlMode = String(parsed.searchParams.get('sslmode') || '').toLowerCase();
    if (urlMode === 'disable') return false;
    if (urlMode === 'require' || urlMode === 'verify-full' || urlMode === 'verify-ca') return { rejectUnauthorized: false };
    if (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1' || !parsed.hostname.includes('.')) {
      return false;
    }
  } catch { /* fallback to SSL for cloud URLs */ }
  return { rejectUnauthorized: false };
}

/**
 * Write-through + startup-hydrate PostgreSQL store for server.js.
 * Keeps all synchronous disk reads/writes fast while persisting every
 * invoice, client, product, setting, history log, trash item, and PDF
 * into a single `fgsb_store` table when DATABASE_URL is configured.
 */
export function createPgStore({ appHome, makeDir, ignoredDataNames = new Set(['backups', 'errors.log', 'port.txt', 'server.lock', 'phone-access']) }) {
  const connectionString = String(process.env.DATABASE_URL || '').trim();
  if (!connectionString) {
    return {
      enabled: false,
      init: async () => {},
      syncFile: () => {},
      syncText: () => {},
      syncBinary: () => {},
      deleteFile: () => {},
      moveFile: () => {},
      syncDataSnapshot: () => {},
      flush: async () => {},
      close: async () => {},
      status: () => ({ enabled: false }),
    };
  }

  let pool = null;
  let ready = false;
  let lastError = '';
  let hydratedCount = 0;
  let queue = Promise.resolve();

  const toRelPath = (absPath) => {
    const resolved = path.resolve(absPath);
    if (!isPathInside(resolved, appHome)) return null;
    const rel = path.relative(appHome, resolved).split(path.sep).join('/');
    if (!rel || rel === '.' || rel.startsWith('..')) return null;
    if (rel.endsWith('.tmp')) return null;
    if (rel.startsWith('data/')) {
      const sub = rel.slice('data/'.length).split('/')[0];
      if (ignoredDataNames.has(sub)) return null;
    }
    return rel;
  };

  const runSerialized = (label, fn) => {
    queue = queue.then(async () => {
      if (!pool) return;
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          await fn(pool);
          lastError = '';
          return;
        } catch (err) {
          lastError = err?.message || String(err);
          if (attempt === 0) {
            await new Promise((r) => setTimeout(r, 300));
          } else {
            console.warn(`[pgStore] ${label} failed: ${lastError}`);
          }
        }
      }
    });
  };

  const upsertSql = `
    INSERT INTO fgsb_store (rel_path, is_binary, data_text, bin_data, updated_at)
    VALUES ($1, $2, $3, $4, NOW())
    ON CONFLICT (rel_path) DO UPDATE SET
      is_binary = EXCLUDED.is_binary,
      data_text = EXCLUDED.data_text,
      bin_data = EXCLUDED.bin_data,
      updated_at = NOW()
  `;

  const syncText = (absPath, text) => {
    const rel = toRelPath(absPath);
    if (!rel) return;
    const content = String(text);
    runSerialized(`upsert ${rel}`, (db) => db.query(upsertSql, [rel, false, content, null]));
  };

  const syncBinary = (absPath, buffer) => {
    const rel = toRelPath(absPath);
    if (!rel) return;
    const buf = Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer);
    runSerialized(`upsert-bin ${rel}`, (db) => db.query(upsertSql, [rel, true, null, buf]));
  };

  const syncFile = (absPath) => {
    const rel = toRelPath(absPath);
    if (!rel || !fs.existsSync(absPath)) return;
    try {
      if (TEXT_EXT_RE.test(rel)) {
        syncText(absPath, fs.readFileSync(absPath, 'utf8'));
      } else {
        syncBinary(absPath, fs.readFileSync(absPath));
      }
    } catch (err) {
      console.warn(`[pgStore] read before sync failed for ${rel}:`, err.message);
    }
  };

  const deleteFile = (absPath) => {
    const rel = toRelPath(absPath);
    if (!rel) return;
    runSerialized(`delete ${rel}`, (db) => db.query('DELETE FROM fgsb_store WHERE rel_path = $1', [rel]));
  };

  const moveFile = (oldAbsPath, newAbsPath) => {
    const oldRel = toRelPath(oldAbsPath);
    const newRel = toRelPath(newAbsPath);
    let payload = null;
    if (newRel && fs.existsSync(newAbsPath)) {
      try {
        if (TEXT_EXT_RE.test(newRel)) {
          payload = { isBinary: false, text: fs.readFileSync(newAbsPath, 'utf8'), bin: null };
        } else {
          payload = { isBinary: true, text: null, bin: fs.readFileSync(newAbsPath) };
        }
      } catch { /* ignore */ }
    }
    if (!oldRel && !newRel) return;
    runSerialized(`move ${oldRel || ''} -> ${newRel || ''}`, async (db) => {
      const client = await db.connect();
      try {
        await client.query('BEGIN');
        if (oldRel) await client.query('DELETE FROM fgsb_store WHERE rel_path = $1', [oldRel]);
        if (newRel && payload) {
          await client.query(upsertSql, [newRel, payload.isBinary, payload.text, payload.bin]);
        }
        await client.query('COMMIT');
      } catch (err) {
        await client.query('ROLLBACK').catch(() => {});
        throw err;
      } finally {
        client.release();
      }
    });
  };

  const collectTree = (rootDir, items = []) => {
    if (!fs.existsSync(rootDir)) return items;
    for (const entry of fs.readdirSync(rootDir, { withFileTypes: true })) {
      const full = path.join(rootDir, entry.name);
      if (entry.isDirectory()) {
        const rel = toRelPath(path.join(full, '_probe'));
        if (rel) collectTree(full, items);
      } else {
        const rel = toRelPath(full);
        if (!rel) continue;
        try {
          if (TEXT_EXT_RE.test(rel)) {
            items.push({ rel, isBinary: false, text: fs.readFileSync(full, 'utf8'), bin: null });
          } else {
            items.push({ rel, isBinary: true, text: null, bin: fs.readFileSync(full) });
          }
        } catch { /* ignore unreadable file */ }
      }
    }
    return items;
  };

  const syncDataSnapshot = () => {
    const items = collectTree(path.join(appHome, 'data'));
    runSerialized('syncDataSnapshot', async (db) => {
      const client = await db.connect();
      try {
        await client.query('BEGIN');
        await client.query("DELETE FROM fgsb_store WHERE rel_path LIKE 'data/%'");
        for (const item of items) {
          await client.query(upsertSql, [item.rel, item.isBinary, item.text, item.bin]);
        }
        await client.query('COMMIT');
      } catch (err) {
        await client.query('ROLLBACK').catch(() => {});
        throw err;
      } finally {
        client.release();
      }
    });
  };

  const createTableSql = `
      CREATE TABLE IF NOT EXISTS fgsb_store (
        rel_path TEXT PRIMARY KEY,
        is_binary BOOLEAN NOT NULL DEFAULT FALSE,
        data_text TEXT,
        bin_data BYTEA,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `;

  const init = async () => {
    const { default: pg } = await import('pg');
    const { Pool } = pg;
    const makePool = (ssl) => {
      const p = new Pool({
        connectionString,
        ssl,
        max: 5,
        idleTimeoutMillis: 30_000,
      });
      p.on('error', (err) => {
        lastError = err?.message || String(err);
        console.warn('[pgStore] pool error:', lastError);
      });
      return p;
    };

    const initialSsl = shouldUseSsl(connectionString);
    pool = makePool(initialSsl);
    try {
      await pool.query(createTableSql);
    } catch (err) {
      const msg = String(err?.message || '');
      const retrySsl = initialSsl && /does not support ssl/i.test(msg)
        ? false
        : !initialSsl && /ssl|no pg_hba\.conf entry/i.test(msg)
          ? { rejectUnauthorized: false }
          : null;
      if (retrySsl === null) throw err;
      await pool.end().catch(() => {});
      pool = makePool(retrySsl);
      await pool.query(createTableSql);
    }

    const { rows } = await pool.query('SELECT rel_path, is_binary, data_text, bin_data FROM fgsb_store');
    if (rows.length > 0) {
      for (const row of rows) {
        const target = path.resolve(appHome, row.rel_path);
        if (!isPathInside(target, appHome)) continue;
        if (!toRelPath(target)) continue;
        makeDir(path.dirname(target));
        if (row.is_binary) {
          fs.writeFileSync(target, row.bin_data || Buffer.alloc(0));
        } else {
          fs.writeFileSync(target, row.data_text || '', 'utf8');
        }
        hydratedCount += 1;
      }
    } else {
      // First boot against an empty DB: seed any existing local books (if any).
      const initial = [
        ...collectTree(path.join(appHome, 'data')),
        ...collectTree(path.join(appHome, 'Saved Invoices')),
        ...collectTree(path.join(appHome, 'Trash')),
      ];
      if (initial.length > 0) {
        const client = await pool.connect();
        try {
          await client.query('BEGIN');
          for (const item of initial) {
            await client.query(upsertSql, [item.rel, item.isBinary, item.text, item.bin]);
          }
          await client.query('COMMIT');
        } catch (err) {
          await client.query('ROLLBACK').catch(() => {});
          throw err;
        } finally {
          client.release();
        }
      }
    }
    ready = true;
    console.log(`  PostgreSQL storage connected (restored ${hydratedCount} file${hydratedCount === 1 ? '' : 's'}).`);
  };

  const flush = async () => {
    await queue;
  };

  const close = async () => {
    await flush();
    if (pool) {
      await pool.end().catch(() => {});
      pool = null;
    }
  };

  return {
    enabled: true,
    init,
    syncFile,
    syncText,
    syncBinary,
    deleteFile,
    moveFile,
    syncDataSnapshot,
    flush,
    close,
    status: () => ({ enabled: true, ready, hydratedCount, lastError }),
  };
}
