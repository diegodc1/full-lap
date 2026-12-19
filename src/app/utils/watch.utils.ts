import { SessionRes } from '../models/session.model';
import { Transmission } from '../models/transmission.model';
import { formatTime } from './date.utils';
import { webUrl } from './source.utils';

export interface WatchLink {
  name: string;
  platformType: string;
  color: string;
  href: string;
  live: boolean;
}

export interface WatchGroup {
  key: string;
  label: string | null;
  links: WatchLink[];
}

const NO_BROADCAST = /sem transmiss[aã]o/i;

/** The exact link of the live when the session has one, otherwise the channel's own address. */
export function watchLink(transmission: Transmission): WatchLink {
  const exact = webUrl(transmission.sessionUrl)?.href;
  return {
    name: transmission.name,
    platformType: transmission.platformType,
    color: transmission.color,
    href: exact ?? webUrl(transmission.url)?.href ?? '',
    live: !!exact,
  };
}

const linksOf = (session: SessionRes): WatchLink[] => {
  const byName = new Map<string, WatchLink>();
  for (const t of session.transmissions ?? []) {
    if (!NO_BROADCAST.test(t.name) && !byName.has(t.name)) byName.set(t.name, watchLink(t));
  }
  return [...byName.values()];
};

const signature = (links: WatchLink[]): string => links.map(l => `${l.name}|${l.href}`).sort().join('\n');

const sessionLabel = (session: SessionRes): string => {
  const time = session.datetime ? formatTime(session.datetime) : '';
  return time ? `${session.name} · ${time}` : session.name;
};

/**
 * One group with no label while every session shows the same channels and links;
 * otherwise one group per session, so each live link stays with its own session.
 */
export function watchGroups(sessions: SessionRes[] | null | undefined): WatchGroup[] {
  const withLinks = (sessions ?? [])
    .map(session => ({ session, links: linksOf(session) }))
    .filter(entry => entry.links.length > 0);
  if (!withLinks.length) return [];

  const same = withLinks.every(e => signature(e.links) === signature(withLinks[0].links));
  if (same) return [{ key: 'all', label: null, links: withLinks[0].links }];
  return withLinks.map(e => ({ key: e.session.id, label: sessionLabel(e.session), links: e.links }));
}
