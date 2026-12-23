// Conexión a Postgres. La base de datos solo se toca desde el servidor, nunca desde la página.
import pg from "pg";

export const databaseUrl = () => process.env.DATABASE_URL || process.env.POSTGRES_URL || "";
let pool, ready;

const SCHEMA = `
  select pg_advisory_xact_lock(7302119);
  create table if not exists familia_documentos (coleccion text not null, id text not null, datos jsonb not null, actualizado timestamptz not null default now(), primary key (coleccion, id));
  create table if not exists familia_estado (id int primary key check (id = 1), version bigint not null);
  insert into familia_estado values (1, 0) on conflict do nothing;
  create table if not exists familia_intentos (origen text not null, momento timestamptz not null default now());
  create index if not exists familia_intentos_momento on familia_intentos (momento);`;

/** Devuelve la conexión con las tablas ya creadas. No hace falta ningún paso manual al publicar. */
export async function getPool() {
  if (!pool) {
    pool = new pg.Pool({ connectionString: databaseUrl(), max: 3, connectionTimeoutMillis: 10_000, idleTimeoutMillis: 10_000 });
    pool.on("error", (e) => console.error("[base de datos]", e.message));
  }
  ready ??= transaction(pool, (c) => c.query(SCHEMA)).catch((e) => { ready = undefined; throw e; });
  await ready;
  return pool;
}
export async function transaction(p, work) {
  const c = await p.connect();
  try {
    await c.query("begin");
    const out = await work(c);
    await c.query("commit");
    return out;
  } catch (e) { await c.query("rollback").catch(() => {}); throw e; } finally { c.release(); }
}
/** Solo para las pruebas. */
export async function closePool() { await pool?.end(); pool = ready = undefined; }
