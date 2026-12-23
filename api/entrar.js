import { closeSession, json, notConfigured, openSession } from "../server/acceso.js";

/** Entrar con la clave familiar. */
export async function POST(request) {
  try { return notConfigured() ?? (await openSession(request)); } catch (e) { console.error("[entrar]", e); return json({ code: "error_servidor" }, 500); }
}
/** Salir en este dispositivo. */
export function DELETE() { return closeSession(); }
