import { SessionRes } from '../models/session.model';
import { formatDateInfo } from './date.utils';

export interface ScheduleDay {
  key: string;
  heading: string;
  caption: string;
  sessions: SessionRes[];
}

const byTime = (a: SessionRes, b: SessionRes) => a.datetime.localeCompare(b.datetime);

/**
 * Sessions grouped by day, in time order. Sessions without a time go last, under "Horário a confirmar";
 * with no time at all the schedule is not out yet, so there is nothing to list.
 */
export function scheduleDaysOf(sessions: SessionRes[] | null | undefined): ScheduleDay[] {
  const dated = (sessions ?? []).filter(s => s.datetime).sort(byTime);
  if (!dated.length) return [];

  const days = new Map<string, ScheduleDay>();
  for (const session of dated) {
    const key = session.datetime.slice(0, 10);
    const day = days.get(key) ?? {
      key,
      heading: formatDateInfo(session.datetime, 'weekday'),
      caption: formatDateInfo(session.datetime, 'full'),
      sessions: [],
    };
    day.sessions.push(session);
    days.set(key, day);
  }

  const undated = (sessions ?? []).filter(s => !s.datetime);
  const tbd = { key: 'tbd', heading: 'Horário a confirmar', caption: '', sessions: undated };
  return undated.length ? [...days.values(), tbd] : [...days.values()];
}

/** The first session with a time, which is when the event starts. */
export function firstSessionTime(sessions: SessionRes[] | null | undefined): string | null {
  return (sessions ?? []).filter(s => s.datetime).sort(byTime)[0]?.datetime ?? null;
}
