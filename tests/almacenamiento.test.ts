import { describe, expect, it } from "vitest";
import { editFollowing, setComment, setStatus } from "../src/domain/actions";
import { expand } from "../src/domain/schedule";
import { seedOps } from "../src/domain/seed";
import { summarize } from "../src/domain/summary";
import { merge } from "../src/storage/apply";
import { artifactBackend, type ClaudeDb } from "../src/storage/artifact";
import { localBackend } from "../src/storage/local";
import { Store } from "../src/storage/store";

const DAY = "2026-12-22";
/** Base compartida de mentira, con las reglas de la real: `update` exige que el documento exista. */
function fakeDb() {
  const docs = new Map<string, Record<string, unknown>>(), subs: [string, (s: never) => void][] = [];
  const leases = new Map<string, string>(); let failures = 0;
  const send = (col: string, fn: (s: never) => void) => fn({ docs: [...docs].filter(([k]) => k.startsWith(col + "/")).map(([k, v]) => ({ id: k.split("/")[1], data: () => structuredClone(v) })), metadata: { fromCache: false } } as never);
  const change = async (path: string, fn: () => void) => { await Promise.resolve(); if (failures-- > 0) throw { code: "unavailable" }; fn(); subs.filter(([c]) => path.startsWith(c + "/")).forEach(([c, f]) => send(c, f)); };
  const db: ClaudeDb = {
    doc: (p) => ({ set: (d) => change(p, () => docs.set(p, structuredClone(d) as never)), delete: () => change(p, () => docs.delete(p)),
      get: async () => { await Promise.resolve(); return { exists: docs.has(p) }; },
      // Como la real: reserva el turno, pero no crea el documento.
      acquire: async ({ holder }) => { await Promise.resolve(); const l = leases.get(p); if (l && l !== holder) return { acquired: false }; leases.set(p, holder); return { acquired: true }; },
      update: (d) => change(p, () => { if (!docs.has(p)) throw { code: "invalid_argument" }; docs.set(p, merge(docs.get(p)!, structuredClone(d) as never)); }) }),
    collection: (c) => ({ onSnapshot: (next) => { subs.push([c, next as never]); setTimeout(() => send(c, next as never)); return () => {}; } }),
  };
  return { db, docs, fail: (n: number) => { failures = n; } };
}
const tick = () => new Promise((r) => setTimeout(r, 5));
const first = (s: Store, title: string) => expand(s.get().data, DAY, DAY).find((o) => o.title === title)!;

describe("base de datos compartida", () => {
  it("dos dispositivos marcan tareas distintas sin pisarse", async () => {
    const f = fakeDb(), a = new Store(artifactBackend(f.db)), b = new Store(artifactBackend(f.db));
    await tick();
    await a.commit(seedOps(DAY)); await tick();
    expect(b.get().data).toEqual(a.get().data);
    await Promise.all([a.commit(setStatus(first(a, "Matemáticas"), "hecha")), b.commit(setStatus(first(b, "Lectura"), "hecha"))]);
    await tick();
    for (const s of [a, b]) expect([first(s, "Matemáticas").status, first(s, "Lectura").status]).toEqual(["hecha", "hecha"]);
  });
  it("tres dispositivos marcan y escriben a la vez, y la semana siguiente empieza limpia", async () => {
    const f = fakeDb(), s = [1, 2, 3].map(() => new Store(artifactBackend(f.db)));
    await tick(); await s[0].commit(seedOps(DAY)); await tick();
    await Promise.all([
      s[0].commit(setStatus(first(s[0], "Preparar la cena"), "hecha")),
      s[1].commit([...setStatus(first(s[1], "Preparar el almuerzo"), "incumplida"), ...setComment(first(s[1], "Preparar el almuerzo"), "Llegué tarde")]),
      s[2].commit([...setStatus(first(s[2], "Lectura"), "hecha"), ...setComment(first(s[2], "Lectura"), "Leí 20 páginas")]),
    ]);
    await tick();
    for (const x of [...s, new Store(artifactBackend(f.db))]) {
      await tick();
      expect(first(x, "Preparar la cena").status).toBe("hecha");
      expect(first(x, "Preparar el almuerzo")).toMatchObject({ status: "incumplida", comment: "Llegué tarde" });
      expect(first(x, "Lectura")).toMatchObject({ status: "hecha", comment: "Leí 20 páginas" });
      const next = summarize(x.get().data, "2026-12-28", ["papa"], "2026-12-28"), prev = summarize(x.get().data, "2026-12-21", ["papa"], "2026-12-28");
      expect([next.log.length, next.all.done, next.all.missed]).toEqual([0, 0, 0]);
      expect([prev.log.length, prev.all.done, prev.all.missed]).toEqual([3, 2, 1]);
    }
    // Cambiar la rutina después conserva lo escrito.
    const o = first(s[0], "Lectura");
    await s[0].commit(editFollowing(s[0].get().data, o, { ...o, title: "Leer un cuento", repeat: true, modes: ["vacaciones"], days: [1, 2, 3] })); await tick();
    expect(first(s[1], "Leer un cuento")).toMatchObject({ status: "hecha", comment: "Leí 20 páginas" });
  });
  it("si no se guarda, no lo muestra como hecho y permite reintentar", async () => {
    const f = fakeDb(), a = new Store(artifactBackend({ ...f.db, doc: (p) => ({ ...f.db.doc(p), ...(broken && { update: async () => { throw { code: "quota_exceeded" }; } }) }) }));
    let broken = false;
    await tick(); await a.commit(seedOps(DAY));
    broken = true;
    const err = console.error; console.error = () => {};
    await a.commit(setComment(first(a, "Lectura"), "Terminé el libro")); console.error = err;
    expect(first(a, "Lectura").comment).toBe("");
    broken = false;
    await a.commit(a.get().toast!.retry!);
    expect(first(a, "Lectura").comment).toBe("Terminé el libro");
    expect(JSON.stringify([...f.docs])).toContain("Terminé el libro");
  });
  it("reintenta si falla la conexión y avisa si no lo logra", async () => {
    const f = fakeDb(), a = new Store(artifactBackend(f.db));
    await tick(); await a.commit(seedOps(DAY));
    f.fail(1);
    await a.commit(setStatus(first(a, "Lectura"), "hecha"));
    expect(a.get().toast?.bad).toBeFalsy();
    expect(JSON.stringify([...f.docs])).toContain('"st":"hecha"');
  });
});
it("en el navegador, los datos siguen al volver a abrir y avisa si no hay espacio", async () => {
  const m = new Map<string, string>(); let full = false;
  const storage = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { if (full) throw new Error("quota"); m.set(k, v); } } as Storage;
  const a = new Store(localBackend(storage));
  await a.commit(seedOps(DAY)); await a.commit(setStatus(first(a, "Lectura"), "hecha"));
  expect(first(new Store(localBackend(storage)), "Lectura").status).toBe("hecha");
  full = true;
  const err = console.error; console.error = () => {};
  await a.commit(setStatus(first(a, "Lectura"), "pendiente"));
  console.error = err;
  expect(a.get().toast?.bad).toBe(true);
});
