// Clave familiar (opcional), sesión y límite de intentos.
// Por decisión de la familia, sin CLAVE_FAMILIAR el acceso es libre: quien tenga el enlace ve y cambia todo.
import { createHmac, scryptSync, timingSafeEqual } from "node:crypto";
import { databaseUrl, getPool } from "./db.js";

const COOKIE = "familia_sesion", DAYS = 180, MIN = 10;
const clean = (s) => s.normalize("NFC").trim();
const familyKey = () => clean(process.env.CLAVE_FAMILIAR ?? "");
export const isOpen = () => !familyKey();

let cache = { key: "", secret: Buffer.alloc(0) };
/** El sello de las sesiones sale de la clave: al cambiarla en Vercel, todos los dispositivos deben volver a entrar. */
function secret() {
  const key = familyKey();
  if (cache.key !== key) cache = { key, secret: scryptSync(key, "familia-app:sesion:v1", 32) };
  return cache.secret;
}
const sign = (text) => createHmac("sha256", secret()).update(text).digest("hex");
const same = (a, b) => timingSafeEqual(createHmac("sha256", "comparar").update(a).digest(), createHmac("sha256", "comparar").update(b).digest());

export const json = (body, status = 200, headers = {}) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers } });

/** Una clave demasiado corta no abre la página: se pide corregirla. */
export function notConfigured() {
  if (!isOpen() && familyKey().length < MIN) return json({ code: "falta_clave", minimo: MIN }, 503);
  if (!databaseUrl()) return json({ code: "falta_base" }, 503);
  return null;
}
export function hasSession(request) {
  if (isOpen()) return true;
  const raw = (request.headers.get("cookie") ?? "").split(/;\s*/).find((c) => c.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1) ?? "";
  const [until, seal = ""] = raw.split(".");
  return /^\d+$/.test(until) && Number(until) > Date.now() && same(seal, sign(`sesion:${until}`));
}
const cookie = (value, age) => `${COOKIE}=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${age}${process.env.VERCEL ? "; Secure" : ""}`;
export const closeSession = () => json({ ok: true }, 200, { "set-cookie": cookie("", 0) });

/** Una página ajena no puede enviar JSON a nombre de la familia. */
export async function readJson(request, max) {
  if (!(request.headers.get("content-type") ?? "").startsWith("application/json")) return null;
  const text = await request.text();
  if (text.length > max) return null;
  try { return JSON.parse(text); } catch { return null; }
}
export async function openSession(request) {
  if (isOpen()) return json({ ok: true });
  const body = await readJson(request, 2000);
  if (typeof body?.clave !== "string") return json({ code: "datos_invalidos" }, 400);
  const pool = await getPool();
  const ip = request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "sin-ip";
  const origin = sign(`origen:${ip}`).slice(0, 32);
  // Se anota antes de comprobar: así muchos intentos simultáneos también cuentan.
  await pool.query("insert into familia_intentos (origen) values ($1)", [origin]);
  const { rows: [n] } = await pool.query("select count(*) filter (where origen = $1 and momento > now() - interval '15 minutes')::int as propios, count(*)::int as todos from familia_intentos where momento > now() - interval '1 hour'", [origin]);
  if (n.propios > 10 || n.todos > 300) return json({ code: "muchos_intentos" }, 429);
  if (!same(clean(body.clave), familyKey())) return json({ code: "clave_incorrecta" }, 401);
  await pool.query("delete from familia_intentos where origen = $1 or momento < now() - interval '1 day'", [origin]);
  const until = String(Date.now() + DAYS * 86_400_000);
  return json({ ok: true }, 200, { "set-cookie": cookie(`${until}.${sign(`sesion:${until}`)}`, DAYS * 86_400) });
}
