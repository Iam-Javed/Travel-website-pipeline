import data from "../../content/photos.json";
const photos: Record<string, { alt: string; blur: string }> = data.photos;
const galleries: Record<string, string[]> = data.galleries;
export type Shot = { src: string; alt: string; blur?: string };
export const shot = (src: string): Shot => ({ src, alt: photos[src]?.alt ?? "", blur: photos[src]?.blur });
/** A place's photos, its main one first. */
export const gallery = (slug: string, main: string | null): Shot[] => [...new Set([...(main ? [main] : []), ...(galleries[slug] ?? [])])].map(shot);
