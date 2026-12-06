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
export function sessionTime(datetime: string): string {
  const [date, time] = datetime.split('T');
  return `${dayMonth(date)} ${time.slice(0, 5)}`;
}

function row(label: string, before?: string | null, after?: string | null, session = false): DiffRow {
  return { label, before: before ?? '', after: after ?? '', changed: (before ?? '') !== (after ?? ''), session };
}

/** `29/08 a 30/08/2026`. */
export function dateRange(s: EventSnapshot | null): string {
  if (!s) return '';
  return `${dayMonth(s.dateInitial)} a ${dayMonth(s.dateFinal)}/${s.dateFinal.slice(0, 4)}`;
}

function dayMonth(date: string): string {
  const [, month, day] = date.split('-');
  return `${day}/${month}`;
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
    row(b[i]?.name ?? a[i].name, b[i] && sessionTime(b[i].datetime), a[i] && sessionTime(a[i].datetime), true)
  );
}
