# Plata Silvestre — landing page

Sitio de una sola página para bodas íntimas, elopements y propuestas en el bosque de **Las Cabañas Mavoro** (Jocotitlán, Edo. Méx.), diseñadas y decoradas a mano por **Brenda Barrios Plata**.

Astro 5 · TypeScript · Tailwind 4 · GSAP + ScrollTrigger · Lenis. Salida estática, sin backend.

## Correr en local

```bash
npm install
npm run dev        # http://localhost:4321
npm run build      # revisa tipos (astro check) y genera /dist
npm run preview    # sirve /dist
```

Requiere Node 20 o superior.

## Qué cambiar (todo en `src/config/site.ts`)

| Dato | Campo | Hoy |
| --- | --- | --- |
| **Nombre de la marca** | `name` | `Plata Silvestre` |
| WhatsApp (solo dígitos con lada, ej. `5217131234567`) | `whatsappNumber` | `[WHATSAPP_NUMBER]` |
| Instagram (con `@`) | `instagram` | `[INSTAGRAM]` |
| Enlace de Google Maps | `mapsLink` | `[LINK_MAPS]` (mientras tanto el botón abre una búsqueda de "Las Cabañas Mavoro") |
| Precio Esencial / Bosque y Cabaña / Fin de semana | `prices.*` | `[PRECIO]` |
| Máximo de invitados | `maxGuests` | `[N]` |
| Plan B por lluvia | `rainPlan` | `[PLAN B]` |
| Días para liquidar el resto | `balanceDays` | `[X]` |
| Anticipo | `depositPercent` | `50` |
| URL pública | `url` (y variable `SITE_URL` al compilar) | `https://plata-silvestre.rg-sistemas.com` |

Todo lo que sigue entre corchetes se muestra en la página resaltado con un recuadro punteado, para que nada se publique sin querer. Antes de publicar, busquen `[` en la página. **No se inventó ningún precio, testimonio, cifra ni premio.**

Otros puntos de cambio:
- `public/robots.txt`: la línea `Sitemap:` debe llevar el dominio final.
- `public/og-image.jpg`: imagen al compartir en redes (1200×630). Reemplazar por una foto real con el logo.
- `public/favicon.svg`: favicon.

## Cambiar las fotos

Las fotos actuales son **ilustraciones de ejemplo generadas por código** (no son fotos reales ni de stock). Están en `src/assets/images/` con nombre por función. Para reemplazar una, **guarden una foto con el mismo nombre** (`.jpg`, `.png`, `.webp` o `.avif`) y borren el `.jpg` de ejemplo si cambia la extensión. Se optimiza solo (AVIF/WebP, tamaños responsivos).

| Archivo | Dónde se usa | Proporción sugerida |
| --- | --- | --- |
| `hero.jpg` | Portada | Horizontal 16:10, con espacio libre a la izquierda para el texto |
| `manifesto-bg.jpg` | Fondo del manifiesto (se oscurece) | Horizontal |
| `exp-elopement.jpg`, `exp-propuesta.jpg`, `exp-aniversario.jpg`, `exp-cena.jpg` | Experiencias | Vertical 4:5 |
| `brenda-portrait.jpg` | Retrato de Brenda (marco de arco) | Vertical 4:5 |
| `lugar.jpg` | Las Cabañas Mavoro | Horizontal, con la parte baja tranquila (lleva texto encima) |
| `contacto.jpg` | Fondo del cierre | Horizontal |
| `gallery-01.jpg` … `gallery-10.jpg` | Galería (se respeta la proporción de cada foto) | Mezclar verticales y horizontales |

Para regenerar los ejemplos: `node scripts/make-placeholders.mjs --force`. Los textos alternativos de cada foto están en los componentes (`Gallery.astro`, `Experiences.astro`, …); ajústenlos cuando cambien la foto.

Pendiente: no se incluyó video de portada; la portada usa un zoom lento (Ken Burns) sobre la foto. Si agregan un video corto (menos de 4 MB, mudo, en loop), se puede incorporar en `Hero.astro`.

## Publicar en Cloudflare Pages (`[SUBDOMINIO].rg-sistemas.com`)

1. Suban el repositorio a GitHub.
2. Cloudflare → **Workers & Pages → Create → Pages → Connect to Git** y elijan el repositorio.
3. Configuración de compilación:
   - Framework preset: **Astro**
   - Build command: `npm run build`
   - Build output directory: `dist`
   - Variables de entorno: `NODE_VERSION` = `22` y `SITE_URL` = `https://[SUBDOMINIO].rg-sistemas.com`
4. Cuando termine el primer despliegue: proyecto → **Custom domains → Set up a custom domain** → escriban `[SUBDOMINIO].rg-sistemas.com`.
   - Si `rg-sistemas.com` está en Cloudflare, el registro CNAME se crea solo.
   - Si el DNS está en otro proveedor, creen un **CNAME** `[SUBDOMINIO]` → `<nombre-del-proyecto>.pages.dev`.
5. Actualicen `url` en `src/config/site.ts` y la línea `Sitemap:` de `public/robots.txt` con el dominio final, y vuelvan a publicar.

## Notas técnicas

- Movimiento: Lenis + GSAP. Con `prefers-reduced-motion` se desactivan scroll suave, parallax, scroll horizontal fijado, luciérnagas, cursor y loader.
- El scroll horizontal de experiencias solo se fija en pantallas ≥ 1024 px; en móvil es una pila vertical.
- El formulario no usa servidor: arma un enlace `wa.me` con todos los campos y lo abre.
- Lighthouse móvil (build local): Rendimiento 97 · Accesibilidad 100 · Buenas prácticas 100 · SEO 100.
