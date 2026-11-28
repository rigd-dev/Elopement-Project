# Plata Silvestre — landing page

Sitio de una sola página para bodas íntimas, elopements y propuestas en el bosque de **Las Cabañas Mavoro** (Jocotitlán, Edo. Méx.), diseñadas y decoradas a mano por **Brenda Barrios Plata**.

Astro 5 · TypeScript · Tailwind 4 · GSAP + ScrollTrigger · Lenis. Salida estática, sin backend, sin fotos guardadas (se cargan por URL).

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
- `public/favicon.svg`: favicon.

## Fotos

Las fotos **no se guardan en el repositorio**: el sitio las carga por URL desde Pexels (fotos de uso libre, ver `CREDITS.md`). Todo está en un solo archivo: **`src/config/photos.ts`**, un renglón por foto con su función (`hero`, `exp-elopement`, `gallery-01`…).

Para usar una foto propia (por ejemplo, las de Las Cabañas Mavoro o el trabajo de Brenda), en ese renglón:

1. Quiten `pexels: 123456` y pongan `src: '/photos/hero.jpg'` (con el archivo en `public/photos/`) o `src: 'https://…'`.
2. Ajusten `ratio` (ancho ÷ alto de la foto) y `alt` (descripción en español).
3. Opcional: `pos: '30% 50%'` para elegir qué parte se ve cuando la foto se recorta.

| Rol | Dónde se usa | Proporción sugerida |
| --- | --- | --- |
| `hero` | Portada (los novios deben quedar a la **derecha**; a la izquierda va el texto) | Horizontal |
| `manifesto-bg` | Fondo del manifiesto (se oscurece) | Horizontal |
| `exp-elopement`, `exp-propuesta`, `exp-aniversario`, `exp-cena` | Experiencias | Vertical 4:5 |
| `brenda-portrait` | Retrato de Brenda en marco de arco (**hoy es foto de ejemplo**) | Vertical 4:5 |
| `lugar` | Las Cabañas Mavoro (el texto va abajo) | Horizontal |
| `contacto` | Fondo del cierre | Horizontal |
| `gallery-01` … `gallery-10` | Galería (se respeta la proporción de cada foto) | Mezclar verticales y horizontales |

La imagen para compartir en redes (Open Graph) se toma automáticamente de la foto `hero`, recortada a 1200×630.

**Ojo:** depender de URLs externas significa que si Pexels cambia o retira una foto, esa imagen dejará de verse. Para producción conviene sustituirlas por fotos propias.

Pendiente: no se incluyó video de portada; la portada usa un zoom lento (Ken Burns) sobre la foto.

## Colores

Paleta romántica: palo de rosa oscuro `#2A1418`, vino `#4B1D2B`, crema `#FBF4EC`, rubor `#F3D9D2`, rosa `#C77B8C` / `#9A4054`, dorado champán `#D9B070`, con el verde pino `#1D3B2F` solo como acento en la sección del lugar. Se definen en `src/styles/global.css` (bloque `@theme`).

## Publicar como Worker con archivos estáticos (recomendado)

El repositorio incluye `wrangler.jsonc`, que sirve la carpeta `dist` como *Workers Static Assets*.

1. Cloudflare → **Workers & Pages → Create → Import a repository** y elijan `rigd-dev/Elopement-Project`.
2. Build command: `npm run build` · Deploy command: `npx wrangler deploy`.
3. Variables de entorno de compilación: `NODE_VERSION` = `22` y `SITE_URL` = `https://[SUBDOMINIO].rg-sistemas.com`.
4. Para el subdominio, descomenten `routes` en `wrangler.jsonc` con el subdominio real. Si `rg-sistemas.com` está en la misma cuenta de Cloudflare, el DNS se crea solo en el siguiente despliegue.

Mientras tanto el sitio queda disponible en `elopement-project.<su-cuenta>.workers.dev`. El `name` de `wrangler.jsonc` debe ser idéntico al nombre del Worker en Cloudflare.

## Alternativa: Cloudflare Pages (`[SUBDOMINIO].rg-sistemas.com`)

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
- Lighthouse móvil (build local, con las fotos remotas): Rendimiento 97 · Accesibilidad 100 · Buenas prácticas 100 · SEO 100.
