import { CompareStatus, Confidence, EventSnapshot, Proposal, ProposalSource, SessionSnapshot } from './import.model';
import { sessionTime } from './snapshot-diff';

/** The source behind each field: `base` unless `fields` names another. */
export interface SourceChoice {
  base: string;
  fields: Readonly<Record<string, string>>;
}

export interface CompareRow {
  key: string;
  label: string;
  status: CompareStatus;
  values: Record<string, string | null>;
}

export const CONFIDENCE_LABELS: Record<Confidence, string> = { HIGH: 'Alta', MEDIUM: 'Média', LOW: 'Baixa' };

const FIELD_LABELS: Record<string, string> = { dateInitial: 'Início', dateFinal: 'Fim', location: 'Local' };
const SESSION = 'session:';
const EMPTY: EventSnapshot = { name: '', location: null, dateInitial: '', dateFinal: '', sessions: [] };

export const sourcesOf = (p: Proposal): ProposalSource[] => p.sources ?? [];
export const hasManySources = (p: Proposal) => sourcesOf(p).length > 1;
export const isWebUrl = (url: string | null) => !!url && /^https?:\/\//i.test(url);

export function defaultChoice(p: Proposal): SourceChoice {
  return { base: p.suggestedSourceKey ?? sourcesOf(p)[0].sourceKey, fields: {} };
}

export const wholeSource = (key: string): SourceChoice => ({ base: key, fields: {} });

export const chosenFor = (choice: SourceChoice, field: string) => choice.fields[field] ?? choice.base;

/** Picking the base source for a field drops the override. */
export function withField(choice: SourceChoice, field: string, key: string): SourceChoice {
  const { [field]: _, ...rest } = choice.fields;
  return { base: choice.base, fields: key === choice.base ? rest : { ...rest, [field]: key } };
}

export function compareRows(p: Proposal): CompareRow[] {
  const c = p.comparison;
  if (!c) return [];
  return [...c.fields, ...c.sessions].map(f => ({
    key: f.field,
    label: FIELD_LABELS[f.field] ?? f.name ?? sessionName(p, f.field),
    status: f.status,
    values: shown(f.values),
  }));
}

/** The event the choice builds, before the API validates it. */
export function preview(p: Proposal, choice: SourceChoice): EventSnapshot {
  const snapshot = (key: string) => sourcesOf(p).find(s => s.sourceKey === key)?.snapshot ?? EMPTY;
  const base = snapshot(choice.base);
  let result: EventSnapshot = { ...base, name: (p.after ?? base).name };
  for (const [field, key] of Object.entries(choice.fields)) {
    result = field.startsWith(SESSION)
      ? { ...result, sessions: withSession(result.sessions, snapshot(key).sessions, field.slice(SESSION.length)) }
      : { ...result, [field]: snapshot(key)[field as keyof EventSnapshot] };
  }
  return { ...result, sessions: [...result.sessions].sort((a, b) => a.datetime.localeCompare(b.datetime)) };
}

export function approveFields(choice: SourceChoice): { sourceKey: string } | { merge: { base: string; fields: Record<string, string> } } {
  return Object.keys(choice.fields).length === 0
    ? { sourceKey: choice.base }
    : { merge: { base: choice.base, fields: { ...choice.fields } } };
}

/** `session:RACE#1` named as the first source that has it calls it. */
function sessionName(p: Proposal, field: string): string {
  const [type, n] = field.slice(SESSION.length).split('#');
  for (const s of sourcesOf(p)) {
    const session = s.snapshot?.sessions.filter(x => x.type === type)[Number(n) - 1];
    if (session) return session.name;
  }
  return field;
}

function shown(values: Record<string, string | null>): Record<string, string | null> {
  return Object.fromEntries(Object.entries(values).map(([k, v]) => [k, v && format(v)]));
}

function format(value: string): string {
  if (/^\d{4}-\d{2}-\d{2}T/.test(value)) return sessionTime(value);
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value.split('-').reverse().join('/');
  return value;
}

/** Replaces the `n`th session of a type (`RACE#1`) with the other source's, or drops it if that source lacks it. */
function withSession(sessions: SessionSnapshot[], from: SessionSnapshot[], key: string): SessionSnapshot[] {
  const [type, n] = key.split('#');
  const index = Number(n) - 1;
  const incoming = from.filter(s => s.type === type)[index];
  const current = sessions.filter(s => s.type === type)[index];
  const rest = sessions.filter(s => s !== current);
  return incoming ? [...rest, incoming] : rest;
}
