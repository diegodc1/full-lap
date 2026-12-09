import { environment } from '../../environments/environment';
import { Circuit } from '../models/circuit.model';
import { httpsUrl, webUrl } from './source.utils';

const apiOrigin = new URL(environment.apiUrl).origin;

export interface CircuitPhoto {
  src: string;
  author: string;
  license: string;
  authorUrl: string | null;
}

/** Admin uploads come back as a full URL or as /api/...; older circuits point to a file under the site's assets. */
export function circuitImageUrl(path: string | null | undefined): string | null {
  const value = path?.trim();
  if (!value) return null;
  if (/^https?:/i.test(value)) return webUrl(value)?.href ?? null;
  if (value.startsWith('/api/')) return apiOrigin + value;
  return 'assets' + (value.startsWith('/') ? value : `/${value}`);
}

/** The stored layout first, then pathImage, so a failed download can still show the local asset. */
export function layoutImageSources(c: { layoutImageUrl?: string | null; pathImage?: string | null }): string[] {
  const sources = [httpsUrl(c.layoutImageUrl), circuitImageUrl(c.pathImage)];
  return [...new Set(sources.filter((s): s is string => !!s))];
}

/** A photo is only shown with its author and licence, as the licence requires. */
export function circuitPhoto(c: Pick<Circuit, 'photoUrl' | 'photoCredit' | 'photoLicense' | 'photoSourceUrl'>): CircuitPhoto | null {
  const src = httpsUrl(c.photoUrl);
  const author = c.photoCredit?.trim();
  const license = c.photoLicense?.trim();
  if (!src || !author || !license) return null;
  return { src, author, license, authorUrl: httpsUrl(c.photoSourceUrl) };
}
