import { EventSnapshot, SessionSnapshot } from './import.model';

export interface DiffRow {
  label: string;
  before: string;
  after: string;
  changed: boolean;
  session: boolean;
}

/** Before and after of an event, field by field and session by session, in Brasília time. */
export function diffRows(before: EventSnapshot | null, after: EventSnapshot | null): DiffRow[] {
  const hasCircuit = !!(before?.circuit || after?.circuit);
  return [
    row('Nome', before?.name, after?.name),
    ...(hasCircuit ? [row('Circuito', before?.circuit, after?.circuit)] : []),
    row('Local', before?.location, after?.location),
    row('Datas', dateRange(before), dateRange(after)),
    ...sessionRows(before?.sessions ?? [], after?.sessions ?? []),
  ];
}

/** `2026-12-06T10:00:00` as `06/12 10:00`. */
export function sessionTime(datetime: string | null | undefined): string {
  if (!datetime) return '';
  const [date, time] = datetime.split('T');
  const dm = dayMonth(date);
  return time ? `${dm} ${time.slice(0, 5)}`.trim() : dm;
}

function row(label: string, before?: string | null, after?: string | null, session = false): DiffRow {
  return { label, before: before ?? '', after: after ?? '', changed: (before ?? '') !== (after ?? ''), session };
}

/** `29/08 a 30/08/2026`. */
export function dateRange(s: EventSnapshot | null): string {
  if (!s?.dateInitial && !s?.dateFinal) return '';
  const start = s.dateInitial ? dayMonth(s.dateInitial) : '';
  const end = s.dateFinal ? `${dayMonth(s.dateFinal)}/${s.dateFinal.slice(0, 4)}` : '';
  if (start && end) return `${start} a ${end}`;
  return start || end;
}

function dayMonth(date: string): string {
  const parts = date.split('-');
  return parts.length >= 3 ? `${parts[2]}/${parts[1]}` : date;
}

/** Sessions paired by type and order, as the API applies them. */
function sessionRows(before: SessionSnapshot[], after: SessionSnapshot[]): DiffRow[] {
  const types = [...new Set([...after, ...before].map(s => s.type))];
  return types.flatMap(type => pairByType(before, after, type));
}

function pairByType(before: SessionSnapshot[], after: SessionSnapshot[], type: string): DiffRow[] {
  const b = before.filter(s => s.type === type);
  const a = after.filter(s => s.type === type);
  return Array.from({ length: Math.max(b.length, a.length) }, (_, i) =>
    row(b[i]?.name ?? a[i]?.name ?? '', b[i] && sessionTime(b[i].datetime), a[i] && sessionTime(a[i].datetime), true)
  );
}
