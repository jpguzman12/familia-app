import { describe, expect, it } from "vitest";
import { create, duplicate, editFollowing, editOnce, removeFollowing, removeOnce, setMode, setStatus, type Draft } from "../src/domain/actions";
import { addDays, monday, weekday } from "../src/domain/dates";
import { clashes, commonWindows, houseMinutes, activeSeries, review, sleepMinutes } from "../src/domain/review";
import { expand, getConfig, modeOn } from "../src/domain/schedule";
import { seedOps } from "../src/domain/seed";
import { history, summarize } from "../src/domain/summary";
import type { Data, Occurrence, Op } from "../src/domain/types";
import { validateDraft } from "../src/domain/validate";
import { apply, inverse } from "../src/storage/apply";
import { fromBackup, toBackup } from "../src/storage/backup";
import { emptyData } from "../src/storage/types";

const run = (d: Data, ops: Op[]) => ops.reduce(apply, d);
const seeded = (from = "2026-12-21") => run(emptyData(), seedOps(from));
const LUN = "2026-12-21", IDS = ["papa", "mama", "samuel"];
const week = (d: Data, m = LUN) => expand(d, m, addDays(m, 6));
const pick = (d: Data, title: string, date: string, who = "samuel") => week(d, monday(date)).find((o) => o.title === title && o.date === date && o.members.includes(who))!;
const draft = (o: Occurrence, p: Partial<Draft> = {}): Draft => ({ title: o.title, cat: o.cat, members: o.members, start: o.start, dur: o.dur, notes: o.notes, date: o.date, repeat: true, modes: ["vacaciones"], days: [1, 2, 3, 4, 5, 6], ...p });

describe("modalidades", () => {
  it("usa vacaciones en diciembre y enero, y temporada escolar de febrero a noviembre", () => {
    const c = getConfig(seeded())!;
    expect(["2026-12-31", "2027-01-31", "2027-02-01", "2027-11-30", "2027-12-01"].map((x) => modeOn(c, x))).toEqual(["vacaciones", "vacaciones", "escolar", "escolar", "vacaciones"]);
  });
  it("cambiar la modalidad hoy no altera las semanas anteriores", () => {
    let d = seeded("2026-12-07");
    const before = week(d, "2026-12-07");
    d = run(d, setMode(d, { mode: "escolar" }, "2026-12-22"));
    expect(week(d, "2026-12-07")).toEqual(before);
    expect(modeOn(getConfig(d)!, "2026-12-22")).toBe("escolar");
    d = run(d, setMode(d, { mode: "auto" }, "2026-12-22"));
    expect(modeOn(getConfig(d)!, "2026-12-22")).toBe("vacaciones");
  });
  it("el domingo es de familia, sin limpieza general ni matemáticas", () => {
    for (const m of [LUN, "2027-02-08"]) {
      const sun = week(seeded(), m).filter((o) => weekday(o.date) === 0);
      expect(sun.some((o) => o.title === "Tarde en familia" && o.members.length === 3)).toBe(true);
      expect(sun.some((o) => o.cat === "hogar" || o.cat === "estudio")).toBe(false);
    }
  });
});

describe("organización sugerida", () => {
  it.each(["vacaciones", "escolar"] as const)("en %s respeta trabajo, clases y sueño, y nadie tiene dos cosas a la vez", (mode) => {
    const d = seeded();
    expect(review(d, getConfig(d)!, mode, LUN).filter((f) => f.level === "conflicto")).toEqual([]);
  });
  it("incluye todas las tareas del hogar en las dos modalidades", () => {
    const need = ["Lavar ", "Tender", "Doblar", "Preparar el desayuno", "Preparar el almuerzo", "Preparar la cena", "platos del desayuno", "platos del almuerzo", "platos de la cena", "Barrer", "Trapear", "baño", "Limpiar mi habitación", "habitación de los adultos", "basura"];
    for (const m of [LUN, "2027-02-08"]) { const t = week(seeded(), m).map((o) => o.title); for (const n of need) expect(t.some((x) => x.includes(n)), `${m} ${n}`).toBe(true); }
    expect(week(seeded()).filter((o) => o.title === "Sacar la basura").map((o) => weekday(o.date))).toEqual([1, 3, 5]);
    for (const m of [LUN, "2027-02-08"]) for (const o of week(seeded(), m).filter((x) => x.title === "Sacar la basura")) expect(o.start >= "18:00" && o.start <= "18:50").toBe(true);
  });
  it.each(["vacaciones", "escolar"] as const)("cada comida del día tiene cocina y platos asignados (%s)", (mode) => {
    const rows = activeSeries(seeded(), mode, LUN);
    for (const t of ["Preparar el desayuno", "Preparar el almuerzo", "Preparar la cena", "Lavar platos del desayuno", "Lavar platos del almuerzo", "Lavar platos de la cena"])
      for (const day of [0, 1, 2, 3, 4, 5, 6]) expect(rows.filter((s) => s.title.replace(" y secar", "") === t && s.days.includes(day)).length, `${t} ${day}`).toBe(day ? 1 : 0);
  });
  it.each(["vacaciones", "escolar"] as const)("reparte el hogar entre los adultos y a Samuel le deja poco (%s)", (mode) => {
    const rows = activeSeries(seeded(), mode, LUN), [p, m, s] = IDS.map((i) => houseMinutes(rows, i));
    console.log(mode, { p, m, s });
    expect(Math.abs(p - m) / (p + m)).toBeLessThan(0.15);
    // En vacaciones la familia decidió que Samuel barra, trapee y lave la losa; aun así, nunca más que un adulto.
    if (mode === "vacaciones") expect(s).toBeLessThanOrEqual(Math.max(p, m));
    else expect(s / (p + m + s)).toBeLessThan(0.2);
  });
  it("Samuel duerme al menos 9 horas todas las noches", () => {
    const b = Object.values(seeded().blocks);
    for (const mode of ["vacaciones", "escolar"] as const) for (let day = 0; day < 7; day++) expect(sleepMinutes(b, mode, "samuel", day)).toBeGreaterThanOrEqual(540);
  });
});

describe("disponibilidad", () => {
  const blocks = Object.values(seeded().blocks);
  it("detecta quién no puede, persona por persona", () => {
    const c = clashes({ title: "Película", members: IDS, start: "10:00", dur: 60 }, 0, "escolar", blocks);
    expect(c.map((x) => x.member)).toEqual(["mama"]);
  });
  it("encuentra los ratos en común y cambia si cambia un horario", () => {
    expect(commonWindows(blocks, "escolar", 0, IDS)[0]).toEqual({ from: 720, to: 1155 });
    const free = blocks.filter((b) => !(b.member === "mama" && b.kind === "trabajo"));
    expect(commonWindows(free, "escolar", 0, IDS)[0].from).toBe(390);
  });
  it("avisa cuando el sueño no alcanza", () => {
    const d = seeded();
    const s = Object.values(d.blocks).find((b) => b.member === "samuel" && b.kind === "sueno" && b.days.length === 6)!;
    const bad = run(d, [{ type: "set", col: "blocks", id: s.id, data: { ...s, start: "21:00" } }]);
    expect(review(bad, getConfig(bad)!, "escolar", LUN).some((f) => f.level === "conflicto" && f.title.includes("Samuel duerme"))).toBe(true);
  });
});

describe("tareas", () => {
  it("marca con fecha y hora, y desmarca", () => {
    let d = seeded();
    d = run(d, setStatus(pick(d, "Matemáticas", "2026-12-22"), "hecha", "2026-12-22T14:00:00.000Z"));
    expect(pick(d, "Matemáticas", "2026-12-22")).toMatchObject({ status: "hecha", doneAt: "2026-12-22T14:00:00.000Z" });
    expect(pick(d, "Matemáticas", "2026-12-23").status).toBe("pendiente");
    d = run(d, setStatus(pick(d, "Matemáticas", "2026-12-22"), "pendiente"));
    expect(pick(d, "Matemáticas", "2026-12-22")).toMatchObject({ status: "pendiente", doneAt: null });
  });
  it("la semana nueva empieza pendiente y la anterior conserva su avance", () => {
    let d = seeded();
    for (const o of week(d)) d = run(d, setStatus(o, "hecha"));
    expect(summarize(d, LUN, IDS, "2026-12-28").all.pct).toBe(100);
    expect(summarize(d, "2026-12-28", IDS, "2026-12-28").all.done).toBe(0);
    expect(history(d, "2026-12-29")).toEqual(["2026-12-28", LUN]);
  });
  it("cambia solo una vez el responsable", () => {
    let d = seeded();
    const o = pick(d, "Barrer", "2026-12-22");
    d = run(d, editOnce(d, o, draft(o, { members: ["papa"] })));
    expect(pick(d, "Barrer", "2026-12-22", "papa")).toBeTruthy();
    expect(pick(d, "Barrer", "2026-12-29")).toBeTruthy();
  });
  it("reprograma a otra semana sin duplicar", () => {
    let d = seeded();
    const o = pick(d, "Matemáticas", "2026-12-22");
    d = run(d, editOnce(d, o, draft(o, { date: "2026-12-30", start: "16:00" })));
    expect(pick(d, "Matemáticas", "2026-12-22")).toBeUndefined();
    const moved = week(d, "2026-12-28").filter((x) => x.title === "Matemáticas" && x.date === "2026-12-30");
    expect(moved.length).toBe(2);
    d = run(d, setStatus(moved.find((x) => x.start === "16:00")!, "hecha"));
    expect(week(d, "2026-12-28").filter((x) => x.status === "hecha").length).toBe(1);
  });
  it("cambiar esta y las siguientes no toca el historial", () => {
    let d = seeded();
    d = run(d, setStatus(pick(d, "Matemáticas", "2026-12-22"), "hecha"));
    d = run(d, setStatus(pick(d, "Matemáticas", "2026-12-24"), "hecha"));
    const o = pick(d, "Matemáticas", "2026-12-24");
    d = run(d, editFollowing(d, o, draft(o, { title: "Matemáticas con papá", start: "09:00" })));
    expect(pick(d, "Matemáticas", "2026-12-22").status).toBe("hecha");
    expect(pick(d, "Matemáticas", "2026-12-24")).toBeUndefined();
    expect(pick(d, "Matemáticas con papá", "2026-12-24")).toMatchObject({ status: "hecha", start: "09:00" });
    expect(week(d, "2027-01-04").some((x) => x.title === "Matemáticas con papá")).toBe(true);
  });
  it("elimina una vez, o esta y las siguientes", () => {
    let d = seeded();
    d = run(d, removeOnce(pick(d, "Barrer", "2026-12-22")));
    expect(pick(d, "Barrer", "2026-12-22")).toBeUndefined();
    d = run(d, removeFollowing(d, pick(d, "Matemáticas", "2026-12-24")));
    expect(pick(d, "Matemáticas", "2026-12-23")).toBeTruthy();
    expect(pick(d, "Matemáticas", "2026-12-26")).toBeUndefined();
  });
  it("agrega una actividad única y la duplica en las semanas siguientes", () => {
    let d = seeded();
    d = run(d, create(draft(pick(d, "Matemáticas", "2026-12-22"), { title: "Cita médica", repeat: false, date: "2026-12-23" })));
    d = run(d, duplicate(pick(d, "Cita médica", "2026-12-23"), 2));
    expect(expand(d, "2026-12-01", "2027-03-01").filter((o) => o.title === "Cita médica").map((o) => o.date)).toEqual(["2026-12-23", "2026-12-30", "2027-01-06"]);
  });
  it("cualquier cambio se puede deshacer", () => {
    const d = seeded(), o = pick(d, "Matemáticas", "2026-12-24"), base = JSON.stringify(expand(d, LUN, "2027-02-28"));
    for (const ops of [setStatus(o, "hecha"), editOnce(d, o, draft(o, { date: "2027-01-01" })), editFollowing(d, o, draft(o, { title: "X" })), removeOnce(o), removeFollowing(d, o), duplicate(o, 3)]) {
      let x = d; const undo: Op[] = [];
      for (const op of ops) { undo.unshift(inverse(x, op)); x = apply(x, op); }
      expect(JSON.stringify(expand(x, LUN, "2027-02-28"))).not.toBe(base);
      expect(JSON.stringify(expand(run(x, undo), LUN, "2027-02-28"))).toBe(base);
    }
  });
});

it("el descanso y la familia no cuentan en el porcentaje", () => {
  let d = seeded();
  for (const o of week(d).filter((x) => ["descanso", "familia", "libre"].includes(x.cat))) d = run(d, setStatus(o, "hecha"));
  const s = summarize(d, LUN, IDS, LUN);
  expect(s.all.done).toBe(0);
  expect(s.members.every((m) => m.rest.done > 0 && m.family.done > 0)).toBe(true);
});
it("valida los formularios", () => {
  const o = pick(seeded(), "Matemáticas", "2026-12-22");
  expect(validateDraft(draft(o))).toEqual({});
  expect(Object.keys(validateDraft(draft(o, { title: " ", members: [], days: [], modes: [], dur: 0, start: "25:00", date: "2026-02-31" }))).sort()).toEqual(["date", "days", "dur", "members", "modes", "start", "title"]);
});
it("la copia de seguridad recupera todo y rechaza archivos dañados", () => {
  let d = seeded();
  const text = toBackup(d);
  d = run(d, removeFollowing(d, pick(d, "Matemáticas", "2026-12-22")));
  expect(run(d, fromBackup(text, d))).toEqual(seeded());
  for (const bad of ["{", "{}", text.replace('"members": [', '"members": 3, "x": [')]) expect(() => fromBackup(bad, d)).toThrow();
});
