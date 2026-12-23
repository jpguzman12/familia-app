// Lectura y escritura de los datos de la familia.
import { getPool, transaction } from "./db.js";

export const COLLECTIONS = ["config", "series", "blocks", "weeks", "agreements", "incidents"];
const isObj = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
/** Misma regla que `merge` en src/storage/apply.ts; una prueba comprueba que coincidan. */
export function merge(a, b) {
  const out = { ...a };
  for (const [k, v] of Object.entries(b)) if (k !== "__proto__") out[k] = isObj(v) ? merge(isObj(out[k]) ? out[k] : {}, v) : v;
  return out;
}
export const validOps = (ops) => Array.isArray(ops) && ops.length > 0 && ops.length <= 5000 && ops.every((o) =>
  isObj(o) && ["set", "merge", "del"].includes(o.type) && COLLECTIONS.includes(o.col) && typeof o.id === "string" && /^[\w-]{1,80}$/.test(o.id) && (o.type === "del" || isObj(o.data)));

/** Todo en una sola consulta, para que la versión y los datos correspondan al mismo instante. */
export async function readAll(since) {
  const pool = await getPool();
  const { rows: [r] } = await pool.query("select e.version::text, case when e.version::text = $1 then null else (select coalesce(json_agg(json_build_array(coleccion, id, datos)), '[]'::json) from familia_documentos) end as docs from familia_estado e", [since ?? ""]);
  if (!r.docs) return { version: r.version };
  const data = Object.fromEntries(COLLECTIONS.map((c) => [c, {}]));
  for (const [col, id, doc] of r.docs) if (data[col]) data[col][id] = doc;
  return { version: r.version, data };
}
/** Guarda todo o nada. El bloqueo de `familia_estado` pone en fila a los dispositivos: ninguno pisa lo del otro. */
export async function writeAll(ops) {
  return transaction(await getPool(), async (c) => {
    const { rows: [e] } = await c.query("update familia_estado set version = version + 1 where id = 1 returning version::text");
    for (const o of ops) {
      const key = [o.col, o.id];
      if (o.type === "del") { await c.query("delete from familia_documentos where coleccion = $1 and id = $2", key); continue; }
      let data = o.data;
      if (o.type === "merge") {
        const { rows: [old] } = await c.query("select datos from familia_documentos where coleccion = $1 and id = $2", key);
        data = merge(old?.datos ?? {}, o.data);
      }
      await c.query("insert into familia_documentos (coleccion, id, datos) values ($1, $2, $3) on conflict (coleccion, id) do update set datos = excluded.datos, actualizado = now()", [...key, JSON.stringify(data)]);
    }
    return e.version;
  });
}
