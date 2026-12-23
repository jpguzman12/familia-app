# Organización familiar

Aplicación web para repartir tareas, cuidar el descanso y tener más tiempo en familia.

## Usarla sin instalar nada
Abre `entrega/organizacion-familiar.html` con doble clic. Los datos quedan en ese navegador.

## Ejecutar el proyecto
Necesitas [Node.js](https://nodejs.org) 22 o superior.

```bash
npm install
```
```bash
npm run dev
```

| Comando | Qué hace |
| --- | --- |
| `npm test` | Pruebas de reglas, horarios y guardado |
| `npm run build` | Versión para publicar, en `dist/` |
| `npm run unico` | Versión en un solo archivo, en `entrega/` |

## Documentación
- [Guía para la familia](docs/GUIA.md): cómo usarla y cambiar tareas y horarios.
- [Publicar con clave familiar](docs/PUBLICAR.md): enlace propio, sin cuentas.
- [Arquitectura y ampliaciones](docs/ARQUITECTURA.md): cómo está hecha, límites del guardado y siguientes pasos.
