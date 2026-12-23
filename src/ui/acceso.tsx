import { useState, type FormEvent } from "react";
import { enter, type Access } from "../storage/servidor";
import { Field } from "./bits";

const TEXT: Partial<Record<Access, string>> = {
  clave_incorrecta: "Esa no es la clave. Revisa mayúsculas y espacios.",
  muchos_intentos: "Hubo muchos intentos. Espera 15 minutos y vuelve a probar.",
  sin_conexion: "No hay conexión. Revisa el internet y vuelve a intentar.",
  falta_clave: "La clave familiar es muy corta. En Vercel, cambia CLAVE_FAMILIAR por una de 10 caracteres o más, o elimínala para entrar sin clave, y vuelve a publicar.",
  falta_base: "Falta la base de datos. En Vercel, conéctala en Storage y vuelve a publicar.",
};
const say = (c: Access) => TEXT[c] ?? "El servidor no respondió. Intenta de nuevo en un momento.";

export function Access({ code, done }: { code: Access; done(): void }) {
  const [key, setKey] = useState(""), [show, setShow] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState("");
  if (code !== "sin_sesion") return <main className="wait"><h1>Todavía no se puede entrar</h1><p role="alert">{say(code)}</p><div className="actions"><button className="btn main" onClick={() => location.reload()}>Volver a intentar</button></div></main>;
  const send = async (e: FormEvent) => {
    e.preventDefault();
    if (!key.trim()) return setError("Escribe la clave.");
    setBusy(true); const c = await enter(key); setBusy(false);
    if (c === "ok") done(); else setError(say(c));
  };
  return <main className="wait"><h1>Organización familiar</h1><form onSubmit={send} noValidate>
    <input type="text" name="username" autoComplete="username" value="familia" readOnly hidden />
    <Field label="Clave de la familia" error={error}><input id="a-key" type={show ? "text" : "password"} autoComplete="current-password" autoCapitalize="none" autoCorrect="off" spellCheck={false} maxLength={200} value={key} onChange={(e) => { setKey(e.target.value); setError(""); }} /></Field>
    <label className="switch"><input id="a-show" type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} /><span>Mostrar la clave</span></label>
    <div className="actions"><button className="btn main" disabled={busy}>{busy ? "Entrando…" : "Entrar"}</button></div></form></main>;
}
