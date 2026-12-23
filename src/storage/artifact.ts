import type { Col } from "../domain/types";
import { COLS, type Backend } from "./types";

type Snap = { docs: { id: string; data(): Record<string, unknown> | undefined }[]; metadata: { fromCache: boolean } };
type Doc = { get(): Promise<{ exists: boolean }>; set(d: object): Promise<void>; update(d: object): Promise<void>; delete(): Promise<void>; acquire(o: { holder: string; ttlMs?: number }): Promise<{ acquired: boolean }> };
export type ClaudeDb = { doc(path: string): Doc; collection(path: string): { onSnapshot(next: (s: Snap) => void, error: (e: { code: string }) => void): () => void } };

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const codeOf = (e: unknown) => (e as { code?: string } | null)?.code ?? "unavailable";

/** Base de datos de la página publicada en Claude: los mismos datos desde cualquier dispositivo con acceso. */
export function artifactBackend(db: ClaudeDb): Backend {
  const holder = Math.random().toString(36).slice(2);
  return {
    where: "compartido",
    start(on) {
      const waiting = new Set<Col>(COLS);
      const slow = setTimeout(() => on.error("La información está tardando en llegar. Revisa tu conexión; seguimos intentando."), 10_000);
      for (const col of COLS) db.collection(col).onSnapshot(
        (s) => {
          on.data(col, Object.fromEntries(s.docs.map((d) => [d.id, d.data()])));
          if (!s.metadata.fromCache) waiting.delete(col);
          if (!waiting.size) { clearTimeout(slow); on.ready(); }
        },
        () => { clearTimeout(slow); on.error("Se perdió la conexión con los datos. Cierra y vuelve a abrir la página."); },
      );
    },
    async write(op) {
      const doc = db.doc(`${op.col}/${op.id}`);
      const run = async () => {
        if (op.type === "del") return doc.delete();
        if (op.type === "set") return doc.set(op.data);
        try { return await doc.update(op.data); } catch (e) { if (codeOf(e) !== "invalid_argument") throw e; }
        // El documento aún no existe. `acquire` solo reserva el turno, no lo crea: quien lo obtiene lo crea y los demás esperan.
        // Así dos dispositivos que marcan a la vez la primera tarea de la semana no se borran entre sí.
        const turn = await doc.acquire({ holder, ttlMs: 5000 });
        if ((await doc.get()).exists) return doc.update(op.data);
        if (!turn.acquired) throw { code: "unavailable" };
        return doc.set(op.data);
      };
      for (let i = 0; ; i++) {
        try { return await run(); } catch (e) {
          if (i >= 4 || !["unavailable", "resource_exhausted"].includes(codeOf(e))) throw e;
          await wait(600 * 2 ** i + Math.random() * 400);
        }
      }
    },
  };
}
