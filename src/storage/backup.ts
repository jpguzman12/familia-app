import type { Col, Data, Op } from "../domain/types";
import { FAMILY } from "../domain/schedule";
import { COLS } from "./types";

/** Copia de seguridad: sirve para guardar, pasar a otro dispositivo o migrar a otra base de datos. */
export const toBackup = (data: Data) => JSON.stringify({ app: "familia-app", version: 1, savedAt: new Date().toISOString(), data }, null, 1);

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const lists: Partial<Record<Col, string[]>> = { config: ["members", "modeLog", "restDays"], series: ["members", "modes", "days"], blocks: ["modes", "days"], agreements: ["members"], incidents: ["members"] };
const texts: Partial<Record<Col, string[]>> = { config: ["familyName"], series: ["title", "cat", "start", "from"], blocks: ["member", "kind", "start", "end"], agreements: ["text"], incidents: ["date"] };

/** Cambios necesarios para reemplazar los datos actuales por los de la copia. Lanza un error si el archivo no sirve. */
export function fromBackup(text: string, current: Data): Op[] {
  let raw: unknown;
  try { raw = JSON.parse(text); } catch { throw new Error("El archivo no es una copia de seguridad válida."); }
  if (!isObj(raw) || raw.app !== "familia-app" || !isObj(raw.data)) throw new Error("El archivo no es una copia de esta aplicación.");
  const data = raw.data, ops: Op[] = [];
  for (const col of COLS) {
    const docs = data[col] ?? {};
    if (!isObj(docs)) throw new Error("La copia está incompleta.");
    for (const [id, doc] of Object.entries(docs)) {
      if (!isObj(doc) || (lists[col] ?? []).some((k) => !Array.isArray(doc[k])) || (texts[col] ?? []).some((k) => typeof doc[k] !== "string")) throw new Error("La copia tiene datos dañados. No se cambió nada.");
      if (JSON.stringify(doc) !== JSON.stringify((current[col] as Record<string, unknown>)[id])) ops.push({ type: "set", col, id, data: doc });
    }
    for (const id of Object.keys(current[col])) if (!(id in docs)) ops.push({ type: "del", col, id });
  }
  if (!isObj(data.config) || !data.config[FAMILY]) throw new Error("La copia no tiene la configuración de la familia.");
  return ops;
}
