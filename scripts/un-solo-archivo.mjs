// Genera entrega/: una versión en un solo archivo .html y los archivos para publicarla en Claude.
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { build } from "vite";
const out = "entrega/pagina";
await rm("entrega", { recursive: true, force: true });
await build({ logLevel: "warn", build: { outDir: out, emptyOutDir: true, cssCodeSplit: false, rollupOptions: { input: "src/main.tsx", output: { format: "iife", inlineDynamicImports: true, entryFileNames: "app.js", assetFileNames: "app[extname]" } } } });
const page = await readFile("index.html", "utf8"), tag = '<script type="module" src="/src/main.tsx"></script>';
const [js, css] = await Promise.all([readFile(`${out}/app.js`, "utf8"), readFile(`${out}/app.css`, "utf8")]);
await mkdir(out, { recursive: true });
await writeFile(`${out}/index.html`, page.replace("</head>", '<link rel="stylesheet" href="app.css">\n</head>').replace(tag, '<script src="app.js"></script>'));
await writeFile("entrega/organizacion-familiar.html", page.replace("</head>", () => `<style>${css}</style>\n</head>`).replace(tag, () => `<script>${js.replace(/<\/script/gi, "<\\/script")}</script>`));
console.log("Listo: entrega/organizacion-familiar.html");
