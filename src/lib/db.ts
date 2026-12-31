import fs from "node:fs/promises";
import path from "node:path";

type Rows<T> = { rows: T[] };
export interface Db {
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<Rows<T>>;
  /** Runs several statements as one all-or-nothing change. */
  script(sql: string): Promise<void>;
  close(): Promise<void>;
}

async function connect(): Promise<Db> {
  const url = process.env.DATABASE_URL;
  if (url) {
    const { default: pg } = await import("pg");
    const pool = new pg.Pool({ connectionString: url.replace("sslmode=require", "sslmode=verify-full"), max: 5 });
    pool.on("error", (e) => console.error("database pool error:", e.message));
    return {
      query: async <T,>(sql: string, params: unknown[] = []) => ({ rows: (await pool.query(sql, params)).rows as T[] }),
      script: async (sql) => {
        const c = await pool.connect();
        try {
          await c.query("BEGIN");
          await c.query(sql);
          await c.query("COMMIT");
        } catch (e) {
          await c.query("ROLLBACK");
          throw e;
        } finally {
          c.release();
        }
      },
      close: () => pool.end(),
    };
  }
  // On Vercel the disk is thrown away, so never fall back to the embedded database there.
  if ((process.env.NODE_ENV === "production" || process.env.VERCEL) && process.env.ALLOW_EMBEDDED_DB !== "1") {
    throw new Error("DATABASE_URL is required in production");
  }
  // Laptop and test mode: real PostgreSQL compiled to WebAssembly, no server to install.
  const { PGlite } = await import("@electric-sql/pglite");
  const dir = process.env.EMBEDDED_DB_DIR ?? ".data/pg";
  if (dir !== "memory://") await fs.mkdir(path.dirname(dir), { recursive: true });
  const lite = await PGlite.create(dir);
  const db: Db = {
    query: async <T,>(sql: string, params: unknown[] = []) => ({ rows: (await lite.query<T>(sql, params)).rows }),
    script: async (sql) => {
      await lite.transaction(async (tx) => { await tx.exec(sql); });
    },
    close: () => lite.close(),
  };
  await migrate(db);
  return db;
}

const g = globalThis as unknown as { __db?: Promise<Db> };
export function getDb(): Promise<Db> {
  if (!g.__db) {
    g.__db = connect();
    g.__db.catch(() => { g.__db = undefined; });
  }
  return g.__db;
}

export async function query<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
  return (await (await getDb()).query<T>(sql, params)).rows;
}

/** Applies each new file in migrations/ once, in order, then loads any missing starter content. */
export async function migrate(db: Db): Promise<string[]> {
  await db.query("CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())");
  const done = new Set((await db.query<{ name: string }>("SELECT name FROM schema_migrations")).rows.map((r) => r.name));
  const dir = path.join(process.cwd(), "migrations");
  const applied: string[] = [];
  for (const file of (await fs.readdir(dir)).filter((f) => /^\d{4}_[a-z0-9_]+\.sql$/.test(f)).sort()) {
    if (done.has(file)) continue;
    const sql = await fs.readFile(path.join(dir, file), "utf8");
    // The lock makes a second migrator wait; its INSERT then fails and rolls back cleanly.
    await db.script(`SELECT pg_advisory_xact_lock(727001);\nINSERT INTO schema_migrations(name) VALUES ('${file}');\n${sql}`);
    applied.push(file);
  }
  await seed(db);
  return applied;
}

async function seed(db: Db) {
  const read = async (f: string) => JSON.parse(await fs.readFile(path.join(process.cwd(), "content", f), "utf8"));
  // Existing rows are left alone, so edits made in the database are never overwritten.
  await db.query(
    `INSERT INTO destinations SELECT * FROM jsonb_populate_recordset(NULL::destinations, $1::jsonb) ON CONFLICT (slug) DO NOTHING`,
    [JSON.stringify(await read("destinations.json"))],
  );
  await db.query(
    `INSERT INTO packages (slug, destination_slug, title, category, days, nights, price_inr, summary, status)
     SELECT slug, destination_slug, title, category, days, nights, price_inr, summary, status
     FROM jsonb_populate_recordset(NULL::packages, $1::jsonb) ON CONFLICT (slug) DO NOTHING`,
    [JSON.stringify(await read("packages.json"))],
  );
}
