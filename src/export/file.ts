type Claude = { use(name: string): Promise<unknown> };
export const claude = () => (window as unknown as { claude?: Claude }).claude;

/** Entrega un archivo a la persona, tanto en la página de Claude como en un navegador normal. */
export async function saveFile(filename: string, data: Blob) {
  const c = claude();
  if (c?.use) {
    const d = (await c.use("downloads")) as { save(f: { filename: string; data: Blob }): Promise<unknown> } | null;
    if (!d) throw new Error("Esta vista no permite descargar archivos.");
    await d.save({ filename, data });
    return;
  }
  const url = URL.createObjectURL(data), a = Object.assign(document.createElement("a"), { href: url, download: filename });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
