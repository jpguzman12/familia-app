import { hasSession, isOpen, json, notConfigured, readJson } from "../server/acceso.js";
import { readAll, validOps, writeAll } from "../server/documentos.js";

const guard = (work) => async (request) => {
  try { return notConfigured() ?? (hasSession(request) ? await work(request) : json({ code: "sin_sesion" }, 401)); } catch (e) { console.error("[datos]", e); return json({ code: "error_servidor" }, 500); }
};
/** Todos los datos, o solo la versión si nada cambió desde `?v=`. */
export const GET = guard(async (request) => json({ ...(await readAll(new URL(request.url, "http://local").searchParams.get("v"))), libre: isOpen() }));
export const POST = guard(async (request) => {
  const body = await readJson(request, 4_000_000);
  if (!validOps(body?.ops)) return json({ code: "datos_invalidos" }, 400);
  return json({ version: await writeAll(body.ops) });
});
