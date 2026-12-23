import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { seedOps } from "../src/domain/seed";
import { apply, merge as pageMerge } from "../src/storage/apply";
import { emptyData } from "../src/storage/types";
// @ts-ignore: código de servidor en JavaScript
import { GET, POST } from "../api/datos.js";
// @ts-ignore
import * as entrar from "../api/entrar.js";
// @ts-ignore
import { closePool, getPool } from "../server/db.js";
// @ts-ignore
import { merge } from "../server/documentos.js";

// Usa una base de datos de prueba: PRUEBAS_DATABASE_URL. Sin ella, estas pruebas se omiten. Borra las tablas de esa base.
const url = process.env.PRUEBAS_DATABASE_URL, KEY = "tres-palabras-largas";
const req = (path: string, method = "GET", body?: unknown, cookie = "", ip = "10.0.0.1", type = "application/json") => new Request(`http://x/api/${path}`, { method, headers: { cookie, "x-real-ip": ip, ...(body ? { "content-type": type } : {}) }, body: body ? JSON.stringify(body) : undefined });
const login = async (clave: string, ip?: string): Promise<Response> => entrar.POST(req("entrar", "POST", { clave }, "", ip));
const session = async () => (await login(KEY)).headers.get("set-cookie")!.split(";")[0];

it("el servidor combina cambios igual que la página", () => {
  const a = { marks: { x: { st: "hecha", ov: { start: "08:00" } } } }, b = { marks: { x: { ov: null, txt: "ok" }, y: { st: "proceso" } } };
  expect(merge(a, b)).toEqual(pageMerge(a, b));
});
it("sin base de datos avisa, y una clave corta no abre la página", async () => {
  delete process.env.CLAVE_FAMILIAR;
  expect((await (await GET(req("datos"))).json()).code).toBe("falta_base");
  process.env.CLAVE_FAMILIAR = "corta";
  for (const r of [await GET(req("datos")), await login("corta")]) expect([r.status, (await r.json()).code]).toEqual([503, "falta_clave"]);
});
describe.skipIf(!url)("servidor con base de datos", () => {
  beforeAll(() => { process.env.DATABASE_URL = url; });
  beforeEach(async () => { process.env.CLAVE_FAMILIAR = KEY; await (await getPool()).query("truncate familia_documentos, familia_intentos"); });
  afterAll(closePool);
  it("sin clave configurada el acceso es libre; al ponerla, se vuelve a pedir", async () => {
    delete process.env.CLAVE_FAMILIAR;
    expect((await POST(req("datos", "POST", { ops: [{ type: "set", col: "config", id: "familia", data: { a: 1 } }] }))).status).toBe(200);
    expect(await (await GET(req("datos"))).json()).toMatchObject({ libre: true, data: { config: { familia: { a: 1 } } } });
    const c = (await login("")).headers.get("set-cookie") ?? "";
    process.env.CLAVE_FAMILIAR = KEY;
    expect((await GET(req("datos", "GET", undefined, c))).status).toBe(401);
  });
  it("sin sesión no entrega ni guarda nada", async () => {
    for (const c of ["", "familia_sesion=", "familia_sesion=99999999999999.abc", "familia_sesion=1.2"]) {
      const g = await GET(req("datos", "GET", undefined, c)), p = await POST(req("datos", "POST", { ops: [{ type: "del", col: "config", id: "familia" }] }, c));
      expect([g.status, p.status, await g.text()]).toEqual([401, 401, '{"code":"sin_sesion"}']);
    }
  });
  it("la clave correcta entra, la incorrecta no, y cambiarla cierra las sesiones", async () => {
    expect((await login("otra-clave-larga")).status).toBe(401);
    const r = await login(`  ${KEY} `), set = r.headers.get("set-cookie")!;
    expect(set).toMatch(/HttpOnly; SameSite=Strict/);
    const c = set.split(";")[0];
    expect((await GET(req("datos", "GET", undefined, c))).status).toBe(200);
    process.env.CLAVE_FAMILIAR = "una-clave-nueva";
    expect((await GET(req("datos", "GET", undefined, c))).status).toBe(401);
  });
  it("frena a quien prueba muchas claves, aunque sea a la vez, sin bloquear a los demás", async () => {
    const r = await Promise.all(Array.from({ length: 25 }, (_, i) => login(`intento-${i}`, "6.6.6.6")));
    expect(r.filter((x) => x.status === 401).length).toBeLessThanOrEqual(10);
    expect((await login(KEY, "6.6.6.6")).status).toBe(429);
    expect((await login(KEY, "7.7.7.7")).status).toBe(200);
  });
  it("guarda todo y lo devuelve igual; sin cambios solo dice la versión", async () => {
    const c = await session(), ops = seedOps("2026-12-23");
    const { version } = await (await POST(req("datos", "POST", { ops }, c))).json();
    const got = await (await GET(req("datos", "GET", undefined, c))).json();
    expect(got).toEqual({ version, libre: false, data: ops.reduce(apply, emptyData()) });
    expect(await (await GET(req(`datos?v=${version}`, "GET", undefined, c))).json()).toEqual({ version, libre: false });
  });
  it("muchos dispositivos marcan a la vez la misma semana sin pisarse", async () => {
    const c = await session();
    await Promise.all(Array.from({ length: 20 }, (_, i) => POST(req("datos", "POST", { ops: [{ type: "merge", col: "weeks", id: "2026-12-21", data: { marks: { [`t${i}`]: { st: "hecha" } } } }] }, c))));
    const { data } = await (await GET(req("datos", "GET", undefined, c))).json();
    expect(Object.keys(data.weeks["2026-12-21"].marks)).toHaveLength(20);
  });
  it("rechaza datos inválidos y no guarda a medias", async () => {
    const c = await session(), good = { type: "set", col: "config", id: "familia", data: { a: 1 } };
    for (const bad of [{ type: "set", col: "otra", id: "x", data: {} }, { type: "set", col: "config", id: "../x", data: {} }, { type: "borrar", col: "config", id: "x" }, null]) expect((await POST(req("datos", "POST", { ops: [good, bad] }, c))).status).toBe(400);
    expect((await POST(req("datos", "POST", { ops: [good] }, c, undefined, "text/plain"))).status).toBe(400);
    expect((await (await GET(req("datos", "GET", undefined, c))).json()).data.config).toEqual({});
  });
});
