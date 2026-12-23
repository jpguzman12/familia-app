# Publicar con enlace propio

**La clave es opcional.** Sin la variable `CLAVE_FAMILIAR` la página abre directo y cualquiera con el enlace puede ver y cambiar todo. Para pedir clave, crea la variable y pulsa **Redeploy**; para quitarla, elimínala y vuelve a publicar.

No hace falta usar la terminal. Los nombres de los botones pueden variar un poco.

## 1. Descargar los datos actuales
En la versión de Claude: **Configuración → Descargar copia de seguridad**. Guarda el archivo `familia-….json`. Háganlo justo antes de cambiarse, y desde ahí marquen solo en la versión nueva.

## 2. Importar en Vercel
1. **Add New → Project** y **Import** en `familia-app`. Si no aparece, usa **Adjust GitHub App Permissions** y dale acceso.
2. Opcional: en **Environment Variables** agrega `CLAVE_FAMILIAR` con la clave que elijan: 10 caracteres o más, por ejemplo tres palabras que no se relacionen con ustedes.
3. Pulsa **Deploy**.

## 3. Conectar la base de datos
1. **Storage → Create Database → Neon (Postgres)**, región Washington, D.C., conectada a `familia-app`. Usa una base nueva, no la de otro proyecto.
2. **Deployments → ⋯ → Redeploy**. Las tablas se crean solas.

## 4. Entrar
1. Abre la dirección `.vercel.app`, escribe la clave, si la tiene, y elige la copia del paso 1.
2. En cada celular: abrir el enlace y **Agregar a pantalla de inicio**.
3. Marca algo en un dispositivo y compruébalo en otro.

## Seguridad
- Con clave, sin ella no se ve ningún dato. Quien la tiene puede ver y cambiar todo.
- Tras 10 intentos fallidos hay que esperar 15 minutos.
- La sesión dura 180 días. Si se pierde un celular o alguien supo la clave: cambia `CLAVE_FAMILIAR` en **Settings → Environment Variables** y pulsa **Redeploy**. Todos deben volver a entrar.
- No guardes la clave ni copias de seguridad en el repositorio. Descarga una copia de vez en cuando.
