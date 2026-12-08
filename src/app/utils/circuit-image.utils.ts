import { environment } from '../../environments/environment';
import { webUrl } from './source.utils';

const apiOrigin = new URL(environment.apiUrl).origin;

/** Admin uploads come back as a full URL or as /api/...; older circuits point to a file under the site's assets. */
export function circuitImageUrl(path: string | null | undefined): string | null {
  const value = path?.trim();
  if (!value) return null;
  if (/^https?:/i.test(value)) return webUrl(value)?.href ?? null;
  if (value.startsWith('/api/')) return apiOrigin + value;
  return 'assets' + (value.startsWith('/') ? value : `/${value}`);
}
