import type { Data, Op } from "../domain/types";

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);
/** Combina objetos campo por campo; las listas y los valores se reemplazan. */
export function merge(a: Obj, b: Obj): Obj {
  const out = { ...a };
  for (const [k, v] of Object.entries(b)) out[k] = isObj(v) ? merge(isObj(out[k]) ? (out[k] as Obj) : {}, v) : v;
  return out;
}
export function apply(d: Data, op: Op): Data {
  const col = { ...(d[op.col] as Record<string, object>) };
  if (op.type === "del") delete col[op.id];
  else col[op.id] = op.type === "set" ? op.data : merge((col[op.id] ?? {}) as Obj, op.data as Obj);
  return { ...d, [op.col]: col };
}
/** Valores anteriores de los campos que toca `patch`; lo que no existía queda en null. */
function previous(before: unknown, patch: Obj): Obj {
  const out: Obj = {};
  for (const [k, v] of Object.entries(patch)) {
    const old = isObj(before) ? before[k] : undefined;
    out[k] = isObj(v) && isObj(old) ? previous(old, v) : (old ?? null);
  }
  return out;
}
export function inverse(d: Data, op: Op): Op {
  const old = (d[op.col] as Record<string, object>)[op.id];
  if (op.type === "merge") return { ...op, data: previous(old, op.data as Obj) };
  return old ? { type: "set", col: op.col, id: op.id, data: old } : { type: "del", col: op.col, id: op.id };
}
