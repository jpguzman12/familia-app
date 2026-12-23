// Prueba en este computador la versión con clave, igual que en Vercel: página de dist/, funciones de api/ y encabezados de vercel.json.
// Necesita DATABASE_URL y CLAVE_FAMILIAR, y antes: npm run vercel-build
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";

const root = new URL("../dist/", import.meta.url).pathname, port = Number(process.env.PORT ?? 3000);
const { headers: [{ headers }] } = JSON.parse(await readFile(new URL("../vercel.json", import.meta.url), "utf8"));
const api = { "/api/entrar": await import("../api/entrar.js"), "/api/datos": await import("../api/datos.js") };
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css" };
createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${port}`);
  for (const h of headers) res.setHeader(h.key, h.value);
  const handler = api[url.pathname]?.[req.method];
  if (handler) {
    const chunks = []; for await (const c of req) chunks.push(c);
    const r = await handler(new Request(url, { method: req.method, headers: { ...req.headers, "x-real-ip": req.socket.remoteAddress }, body: ["GET", "HEAD"].includes(req.method) ? undefined : Buffer.concat(chunks) }));
    r.headers.forEach((v, k) => res.setHeader(k, v));
    return res.writeHead(r.status).end(await r.text());
  }
  const path = normalize(url.pathname === "/" ? "/index.html" : url.pathname);
  try { const file = await readFile(join(root, path)); res.writeHead(200, { "content-type": types[extname(path)] ?? "application/octet-stream" }).end(file); } catch { res.writeHead(404).end("No existe"); }
}).listen(port, () => console.log(`Listo: http://localhost:${port}`));
