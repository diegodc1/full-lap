export interface Source {
  name: string;
  url: string;
}

/** Only web links are shown, so a stored value can never become a script link. */
export function webUrl(value: string | null | undefined): URL | null {
  if (!value) return null;
  try {
    const url = new URL(value.trim());
    return url.protocol === 'https:' || url.protocol === 'http:' ? url : null;
  } catch {
    return null;
  }
}

/** Images and photo credits only accept https, as the API stores them. */
export function httpsUrl(value: string | null | undefined): string | null {
  const url = webUrl(value);
  return url?.protocol === 'https:' ? url.href : null;
}

/** The source a table was read from, as the API stored it on its rows. */
export function sourceOf(rows: { sourceName?: string | null; sourceUrl?: string | null }[]): Source | null {
  const row = rows.find(r => r.sourceName?.trim() && webUrl(r.sourceUrl));
  return row ? { name: row.sourceName!.trim(), url: webUrl(row.sourceUrl)!.href } : null;
}

/** The category's official site: the home page of the first official URL the admin saved. */
export function officialSite(urls: string[] | null | undefined): Source | null {
  const url = (urls ?? []).map(webUrl).find(u => u !== null);
  return url ? { name: url.hostname.replace(/^www\./, ''), url: url.origin } : null;
}
