import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// En la versión con clave, la propuesta con los horarios de la familia no se incluye en el código público.
const blank = process.env.VITE_MODO === "familia" ? [{ find: /^\.\/domain\/seed$/, replacement: fileURLToPath(new URL("./src/domain/seed-vacio.ts", import.meta.url)) }] : [];
export default defineConfig({ base: "./", plugins: [react()], resolve: { alias: blank }, build: { chunkSizeWarningLimit: 1200 } });
