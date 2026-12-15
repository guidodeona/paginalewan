# Activemos Joven

Sitio estático (HTML + CSS + JS sin framework) publicado en Vercel, con Supabase para cuentas, perfiles, comentarios, likes, vistas y newsletter.

## Publicar un artículo nuevo

1. Crear `articulos/<id>.html` (copiar uno existente como base).
2. Sumar la entrada en `data/articles.json`. El `id` tiene que coincidir con el nombre del archivo. `secondaryCategories` es opcional y hace que la nota aparezca también en otras temáticas.
3. Correr `node scripts/sync-layout.js`: le pone el header y el footer correctos y lo agrega al `sitemap.xml`.
4. Correr `python scripts/og-images.py`: genera la imagen para compartir en redes (1200×630) en `assets/images/og/<id>.jpg`. En el `<head>` del artículo, `og:image` y `twitter:image` tienen que apuntar a esa imagen.
5. Revisar que el `<title>` tenga como mucho ~60 caracteres y la `meta description` como mucho ~155: si son más largos, Google los corta en los resultados.

## Cargar podcast, videos y recursos

Todo sale de `data/media.json` (no hay que tocar `multimedia.html`). El formato de cada lista está explicado al principio de `js/media.js`. Por ejemplo, para el podcast:

```json
"podcast": {
  "show": {
    "title": "Nombre del podcast",
    "description": "De qué se trata, en una o dos líneas.",
    "links": { "spotify": "https://open.spotify.com/show/...", "youtube": "https://youtube.com/..." }
  },
  "episodes": [
    { "title": "Ep. 1 — ...", "description": "...", "date": "2026-12-01", "duration": "40 min", "url": "https://open.spotify.com/episode/..." }
  ]
}
```

Los episodios y videos se ordenan solos del más nuevo al más viejo. Las imágenes (`image`) tienen que estar subidas al sitio, en `assets/images/`: la política de seguridad bloquea las imágenes de otros dominios.

## Cambiar el menú o el footer

Editar `partials/header.html` o `partials/footer.html` y correr `node scripts/sync-layout.js`. No hay que tocar cada página a mano.
`node scripts/sync-layout.js --check` solo avisa si alguna página quedó desactualizada.

## Base de datos

Todo el esquema está en `supabase/schema.sql`. Después de cambiarlo, hay que volver a correrlo completo en el SQL Editor de Supabase (es idempotente). Al final del archivo se explica cómo dar permisos de administradora a una cuenta.

Desde el panel de moderación (`admin.html`), las administradoras pueden:
- editar y eliminar comentarios, y revisar o descartar los reportes de comentarios;
- ver, dar de baja y exportar a CSV los suscriptores del newsletter.

## Privacidad

- `politica-de-privacidad.html` describe qué datos se recolectan y cómo ejercer los derechos de la Ley 25.326. Si se agrega una función que guarde datos nuevos (o una herramienta como Google Analytics), hay que actualizarla.
- Desde **Mi perfil**, cada persona puede descargar sus datos (JSON) o eliminar su cuenta (`delete_my_account()` en `supabase/schema.sql`, sección 13).
- Las fuentes (Fredoka y Urbanist) están en `assets/fonts/`: el sitio no carga nada de Google Fonts.

## Qué no se publica

`.vercelignore` excluye `supabase/`, `scripts/`, `partials/`, `assets/images/sin-usar/` y este README.

`404.html` es la página que muestra Vercel ante cualquier dirección inexistente; por eso todos sus links son absolutos (`/...`).
