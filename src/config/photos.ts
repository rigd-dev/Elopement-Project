/**
 * PHOTOS — every picture on the site, by role.
 *
 * Nothing is stored in the repository: each photo is loaded straight from its source URL.
 * Right now they are free Pexels photos (https://www.pexels.com/license/).
 *
 * To use your own photo for a role, either:
 *   - set `src: '/photos/hero.jpg'` and put the file in `public/photos/`  (self-hosted), or
 *   - set `src: 'https://…'` to any other image URL (the optimized variants are skipped).
 * and delete the `pexels` id. Update `ratio` (width ÷ height) and `alt` to match the new picture.
 */
export interface Photo {
  /** Pexels photo id (the number at the end of its page URL). */
  pexels?: number;
  /** Full URL or site path. Overrides `pexels`. */
  src?: string;
  /** width ÷ height of the original; avoids layout shift. */
  ratio: number;
  /** Spanish alt text. */
  alt: string;
  /** CSS object-position for cropping (e.g. '30% 50%'). */
  pos?: string;
}

export const PHOTOS = {
  hero: { pexels: 1295954, ratio: 1.42, pos: '50% 45%', alt: 'Pareja de novios abrazados en un camino entre pinos con luz de atardecer' },
  'manifesto-bg': { pexels: 9143869, ratio: 1.5, alt: '' },
  'exp-elopement': { pexels: 4640916, ratio: 0.8, pos: '50% 40%', alt: 'Pareja abrazada en el bosque entre árboles altos' },
  'exp-propuesta': { pexels: 20181855, ratio: 1.5, pos: '55% 50%', alt: 'Hombre de rodillas pidiendo matrimonio a su pareja' },
  'exp-aniversario': { pexels: 27731817, ratio: 0.667, pos: '50% 50%', alt: 'Pareja caminando de la mano por el bosque' },
  'exp-cena': { pexels: 10810999, ratio: 0.667, pos: '50% 55%', alt: 'Mesa decorada con velas y flores en tonos cálidos' },
  lugar: { pexels: 29000353, ratio: 1.5, pos: '28% 50%', alt: 'Cabaña moderna rodeada de pinos con un sendero en el bosque' },
  contacto: { pexels: 5116976, ratio: 1.502, pos: '50% 50%', alt: '' },
  'brenda-portrait': { pexels: 18938784, ratio: 0.749, pos: '50% 50%', alt: 'Mesa decorada con velas y flores blancas (foto de ejemplo; reemplazar por el retrato de Brenda)' },
  'gallery-01': { pexels: 15970688, ratio: 0.722, alt: 'Novios sonriendo con un ramo de flores naranjas' },
  'gallery-02': { pexels: 4873565, ratio: 0.667, alt: 'Pareja recostada en un picnic sobre el pasto' },
  'gallery-03': { pexels: 22661809, ratio: 0.667, alt: 'Mesa en un jardín con velas, vino y flores para una cena romántica' },
  'gallery-04': { pexels: 722432, ratio: 0.665, alt: 'Luces cálidas con efecto bokeh' },
  'gallery-05': { pexels: 30072081, ratio: 0.667, alt: 'Pareja vestida de blanco caminando de la mano en un campo' },
  'gallery-06': { pexels: 8629762, ratio: 1.502, alt: 'Pareja abrazada sobre una manta de picnic' },
  'gallery-07': { pexels: 5864582, ratio: 0.667, alt: 'Velas encendidas sobre una mesa' },
  'gallery-08': { pexels: 9584940, ratio: 0.667, alt: 'Pareja recostada y sonriendo sobre el pasto' },
  'gallery-09': { pexels: 6408285, ratio: 1.404, alt: 'Manos de una pareja sosteniendo un anillo de compromiso' },
  'gallery-10': { pexels: 9209878, ratio: 0.667, alt: 'Cabaña con terraza de madera entre pinos' },
} satisfies Record<string, Photo>;

export type PhotoName = keyof typeof PHOTOS;

const pexelsBase = (id: number) => `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb`;

/** URL for a photo at a given width (optionally a server-side crop and format). */
export function photoUrl(name: PhotoName, width: number, opts: { height?: number; format?: 'avif' | 'webp' } = {}): string {
  const p: Photo = PHOTOS[name];
  if (p.src) return p.src;
  let url = `${pexelsBase(p.pexels!)}&w=${width}`;
  if (opts.height) url += `&h=${opts.height}&fit=crop`;
  if (opts.format) url += `&fm=${opts.format}`;
  return url;
}

export function photoSrcset(name: PhotoName, widths: number[], format?: 'avif' | 'webp'): string | undefined {
  if (PHOTOS[name as PhotoName] && (PHOTOS[name] as Photo).src) return undefined;
  return widths.map((w) => `${photoUrl(name, w, { format })} ${w}w`).join(', ');
}

/** Source page of a photo, for credits. */
export function photoPage(name: PhotoName): string | undefined {
  const p: Photo = PHOTOS[name];
  return p.pexels ? `https://www.pexels.com/photo/${p.pexels}/` : undefined;
}
