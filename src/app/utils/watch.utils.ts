import { SessionRes } from '../models/session.model';
import { Transmission } from '../models/transmission.model';
import { webUrl } from './source.utils';

export interface WatchLink {
  name: string;
  platformType: string;
  color: string;
  href: string;
}

const NO_BROADCAST = /sem transmiss[aã]o/i;

const channelLink = (transmission: Transmission): WatchLink => ({
  name: transmission.name,
  platformType: transmission.platformType,
  color: transmission.color,
  href: webUrl(transmission.url)?.href ?? '',
});

/** The exact link of the live when the session has one, otherwise the channel's own address. */
export function watchLink(transmission: Transmission): WatchLink {
  const exact = webUrl(transmission.sessionUrl)?.href;
  return exact ? { ...channelLink(transmission), href: exact } : channelLink(transmission);
}

function uniqueByName(transmissions: Transmission[], toLink: (t: Transmission) => WatchLink): WatchLink[] {
  const byName = new Map<string, WatchLink>();
  for (const t of transmissions) {
    if (!NO_BROADCAST.test(t.name) && !byName.has(t.name)) byName.set(t.name, toLink(t));
  }
  return [...byName.values()];
}

/** Where to watch one session: each channel, linking straight to the live when there is one. */
export const sessionLinks = (transmissions: Transmission[] | null | undefined): WatchLink[] =>
  uniqueByName(transmissions ?? [], watchLink);

/** Every place the event is shown, across all sessions and without repeats, linking to the channels. */
export const channelLinks = (sessions: SessionRes[] | null | undefined): WatchLink[] =>
  uniqueByName((sessions ?? []).flatMap(s => s.transmissions ?? []), channelLink);
