# Arquitectura y ampliaciones

```
src/domain/    Reglas sin pantalla: fechas, repeticiones, modalidades, disponibilidad, resumen y datos sugeridos (seed.ts)
src/storage/   Dónde se guarda. Backend es el contrato; local.ts, artifact.ts y servidor.ts lo cumplen
src/ui/        Piezas reutilizables y formulario de actividad
src/screens/   Una pantalla por archivo
src/export/    PDF y descarga de archivos
server/, api/  Clave familiar y base de datos (solo versión con clave)
```

## Cómo se guardan las actividades
- Una **serie** describe la repetición. Las actividades de cada semana se calculan; no se copian.
- Lo que pasa en una fecha (hecha, movida, eliminada) se guarda aparte, por semana. Por eso cada semana empieza pendiente y el historial se conserva.
- Cambiar "este y los siguientes" cierra la serie y crea otra.
- La modalidad se guarda con la fecha desde la que rige.
- La disponibilidad se compara persona por persona. Nunca se supone que todos están libres.

## Límites del guardado en el navegador
- Solo se ve en ese navegador y dispositivo.
- Se pierde al borrar los datos de navegación o usar modo incógnito.
- No hay cuentas: quien use el dispositivo puede ver y cambiar todo.

## Versiones
| Versión | Se guarda en | Cómo se genera |
| --- | --- | --- |
| Archivo `.html` o desarrollo | Navegador (`local.ts`) | `npm run unico`, `npm run dev` |
| Página de Claude | Base de la página (`artifact.ts`) | `npm run unico` |
| Con clave familiar | Postgres (`servidor.ts`, `api/`, `server/`) | `npm run vercel-build` |

Los datos pasan de una a otra con **Descargar copia** y **Restaurar una copia**.

## Versión con clave
- `api/entrar.js` cambia la clave por una sesión firmada (cookie HttpOnly). `api/datos.js` exige esa sesión para leer y guardar. Sin `CLAVE_FAMILIAR`, el acceso es libre.
- Cada guardado es una transacción que pone en fila a los dispositivos y sube una versión. La página pregunta por la versión cada 8 segundos, solo si está a la vista.
- El código de la página se puede leer sin la clave. Por eso `vite.config.ts` cambia `seed.ts` por `seed-vacio.ts`: no pongas datos de la familia en los componentes.
- Pruebas con base real: `PRUEBAS_DATABASE_URL=… npm test` (borra las tablas de esa base). Prueba local completa: `npm run vercel-build` y `npm run familia`.

## Ampliaciones posibles
| Función | Dónde |
| --- | --- |
| Recordatorios en el celular | Servidor con notificaciones que lea `expand()` |
| Usuario por integrante y permisos | `server/acceso.js`; hoy hay una sola clave para todos |
| Más integrantes | `members` ya es una lista; falta el formulario para agregarlos |
| Google Calendar | Exportar el resultado de `expand()` |
