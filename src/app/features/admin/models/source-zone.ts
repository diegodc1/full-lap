import { EventSnapshot, Proposal, SessionSnapshot, SourceZone } from './import.model';
import { sourcesOf } from './sources';
import { sessionTime } from './snapshot-diff';

export const BRASILIA = 'America/Sao_Paulo';
const UTC = 'UTC';
const FIXED_OFFSET = /^([+-])(\d{2}):(\d{2})$/;
const MINUTE = 60_000;

export interface ZoneOption {
  id: string;
  label: string;
}

export interface SessionPreview {
  name: string;
  source: string;
  brasilia: string;
}

/** The zone of the proposal's single source, or of what it will apply. */
export function zoneOf(p: Proposal): SourceZone | null {
  if (p.after?.sourceZone) return p.after.sourceZone;
  const sources = sourcesOf(p);
  return sources.length === 1 ? (sources[0].snapshot?.sourceZone ?? null) : null;
}

export function zoneLabel(id: string | null | undefined): string {
  if (!id) return 'desconhecido';
  if (id === BRASILIA) return 'Horário de Brasília';
  if (id === UTC) return 'UTC';
  return FIXED_OFFSET.test(id) ? `UTC${id}` : id;
}

/** The three common picks first, then every IANA zone the browser knows. */
export function zoneOptions(zone: SourceZone, all: readonly string[] = supportedZones()): ZoneOption[] {
  const common: ZoneOption[] = [
    { id: BRASILIA, label: zoneLabel(BRASILIA) },
    { id: UTC, label: zoneLabel(UTC) },
    ...(zone.trackZoneId ? [{ id: zone.trackZoneId, label: `Fuso do circuito (${zone.trackZoneId})` }] : []),
  ];
  const taken = new Set(common.map(o => o.id));
  const guess = zone.id && !taken.has(zone.id) && !all.includes(zone.id) ? [{ id: zone.id, label: zoneLabel(zone.id) }] : [];
  return [...common, ...guess, ...all.filter(id => !taken.has(id)).map(id => ({ id, label: id }))];
}

export function supportedZones(): string[] {
  return (Intl as unknown as { supportedValuesOf?: (key: string) => string[] }).supportedValuesOf?.('timeZone') ?? [];
}

/** `2027-03-07T15:00:00` written in `zone`, as `yyyy-MM-ddTHH:mm:ss` in Brasília. */
export function toBrasilia(local: string, zone: string): string {
  const wall = Date.parse(`${local.slice(0, 19)}Z`);
  const first = wall - offsetMinutes(zone, wall) * MINUTE;
  const utc = wall - offsetMinutes(zone, first) * MINUTE;
  return new Date(utc + offsetMinutes(BRASILIA, utc) * MINUTE).toISOString().slice(0, 19);
}

/** Every session with a source time, recalculated as the API does on approval. */
export function recalculated(sessions: SessionSnapshot[], zone: string): SessionSnapshot[] {
  return sessions.map(s => (s.sourceLocal ? { ...s, datetime: toBrasilia(s.sourceLocal, zone) } : s));
}

export function withZone(event: EventSnapshot | null, zone: string | null): EventSnapshot | null {
  return event && zone ? { ...event, sessions: recalculated(event.sessions, zone) } : event;
}

export function previewRows(sessions: SessionSnapshot[], zone: string): SessionPreview[] {
  return sessions
    .filter(s => s.sourceLocal)
    .map(s => ({ name: s.name, source: sessionTime(s.sourceLocal), brasilia: sessionTime(toBrasilia(s.sourceLocal!, zone)) }));
}

/** Offset of `zone` from UTC at `instant`, in minutes. */
function offsetMinutes(zone: string, instant: number): number {
  const fixed = FIXED_OFFSET.exec(zone);
  if (fixed) return (fixed[1] === '-' ? -1 : 1) * (Number(fixed[2]) * 60 + Number(fixed[3]));
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric',
    hour: 'numeric', minute: 'numeric', second: 'numeric',
  }).formatToParts(new Date(instant));
  const n = (type: string) => Number(parts.find(p => p.type === type)!.value);
  const shown = Date.UTC(n('year'), n('month') - 1, n('day'), n('hour'), n('minute'), n('second'));
  return Math.round((shown - Math.floor(instant / 1000) * 1000) / MINUTE);
}
