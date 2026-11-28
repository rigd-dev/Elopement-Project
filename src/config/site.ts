/**
 * SINGLE SOURCE OF TRUTH for everything that is unknown or may change.
 * Anything wrapped in [BRACKETS] is a visible placeholder on the site —
 * search the page for "[" before publishing.
 */
export const SITE = {
  /** Brand name. Change here and it changes everywhere (nav, footer, SEO, loader, WhatsApp messages). */
  name: 'Plata Silvestre',
  tagline: 'Bodas íntimas en el bosque',
  owner: 'Brenda Barrios Plata',
  ownerFirstName: 'Brenda',
  venue: 'Las Cabañas Mavoro',
  location: 'Jocotitlán, Estado de México',

  /** Final public URL (also set SITE_URL env var when building). */
  url: 'https://plata-silvestre.rg-sistemas.com',

  // ---- Contact (placeholders until confirmed) ----
  /** Digits only, with country code, e.g. 5217131234567 */
  whatsappNumber: '[WHATSAPP_NUMBER]',
  instagram: '[INSTAGRAM]',
  mapsLink: '[LINK_MAPS]',

  // ---- Business terms (never invented) ----
  prices: {
    esencial: '[PRECIO]',
    bosqueCabana: '[PRECIO]',
    finDeSemana: '[PRECIO]',
  },
  maxGuests: '[N]',
  rainPlan: '[PLAN B]',
  depositPercent: 50,
  balanceDays: '[X]',
} as const;

const isPlaceholder = (v: string) => v.startsWith('[') && v.endsWith(']');

export const hasWhatsapp = !isPlaceholder(SITE.whatsappNumber);
export const hasInstagram = !isPlaceholder(SITE.instagram);
export const hasMaps = !isPlaceholder(SITE.mapsLink);

/** Build a wa.me link with a prefilled message. */
export function waLink(message: string): string {
  const number = hasWhatsapp ? SITE.whatsappNumber : '';
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}
