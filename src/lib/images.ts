import type { ImageMetadata } from 'astro';

const modules = import.meta.glob<{ default: ImageMetadata }>(
  '/src/assets/images/*.{jpg,jpeg,png,webp,avif}',
  { eager: true },
);

/**
 * Resolve an image by its role name (file name without extension).
 * Replace the file in src/assets/images/ with the same name and it swaps everywhere.
 */
export function image(name: string): ImageMetadata {
  const entry = Object.entries(modules).find(([path]) => path.split('/').pop()!.replace(/\.[^.]+$/, '') === name);
  if (!entry) throw new Error(`Missing image "${name}" in src/assets/images/`);
  return entry[1].default;
}
