import { environment } from '../../environments/environment';
import { Circuit } from '../models/circuit.model';
import { httpsUrl } from './source.utils';

const apiOrigin = new URL(environment.apiUrl).origin;

export interface ImageCredit {
  author: string;
  license: string;
  authorUrl: string | null;
}

export interface CircuitPhoto extends ImageCredit {
  src: string;
}

/** Admin uploads come back as a full URL or as /api/...; older circuits point to a file under the site's assets. */
export function circuitImageUrl(path: string | null | undefined): string | null {
  const value = path?.trim();
  if (!value) return null;
  if (/^https?:/i.test(value)) return httpsUrl(value);
  if (value.startsWith('/api/')) return apiOrigin + value;
  return 'assets' + (value.startsWith('/') ? value : `/${value}`);
}

/** The stored layout first, then pathImage, so a failed download can still show the local asset. */
export function layoutImageSources(c: { layoutImageUrl?: string | null; pathImage?: string | null }): string[] {
  const sources = [httpsUrl(c.layoutImageUrl), circuitImageUrl(c.pathImage)];
  return [...new Set(sources.filter((s): s is string => !!s))];
}

function imageCredit(author: string | null | undefined, license: string | null | undefined,
  sourceUrl: string | null | undefined): ImageCredit | null {
  const name = author?.trim();
  const terms = license?.trim();
  return name && terms ? { author: name, license: terms, authorUrl: httpsUrl(sourceUrl) } : null;
}

/** A photo is only shown with its author and licence, as the licence requires. */
export function circuitPhoto(c: Pick<Circuit, 'photoUrl' | 'photoCredit' | 'photoLicense' | 'photoSourceUrl'>): CircuitPhoto | null {
  const src = httpsUrl(c.photoUrl);
  const credit = imageCredit(c.photoCredit, c.photoLicense, c.photoSourceUrl);
  return src && credit ? { src, ...credit } : null;
}

/** The credit of a layout read from Commons; layouts drawn by us have none. */
export const layoutCredit = (c: Pick<Circuit, 'layoutCredit' | 'layoutLicense' | 'layoutSourceUrl'>): ImageCredit | null =>
  imageCredit(c.layoutCredit, c.layoutLicense, c.layoutSourceUrl);
