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
  divergence?: string | null;
  origin?: string | null;
}

export const CONFIDENCE_LABELS: Record<Confidence, string> = { HIGH: 'Alta', MEDIUM: 'Média', LOW: 'Baixa' };

const FIELD_LABELS: Record<string, string> = {
  name: 'Nome',
  circuit: 'Circuito',
  dateInitial: 'Início',
  dateFinal: 'Fim',
  location: 'Local',
};
const SESSION = 'session:';
const EMPTY: EventSnapshot = { name: '', location: null, dateInitial: '', dateFinal: '', sessions: [] };

export const sourcesOf = (p: Proposal): ProposalSource[] => p.sources ?? [];
export const hasManySources = (p: Proposal) => sourcesOf(p).length > 1;
export const isWebUrl = (url: string | null) => !!url && /^https?:\/\//i.test(url);
export const proposalDivergences = (p: Proposal): string[] =>
  p.comparison?.divergences ?? p.divergences ?? p.after?.divergences ?? [];

export function defaultChoice(p: Proposal): SourceChoice {
  return { base: p.suggestedSourceKey ?? sourcesOf(p)[0]?.sourceKey ?? '', fields: {} };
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
  const divergences = proposalDivergences(p);
  const origins = c.fieldOrigins ?? {};
  return [...c.fields, ...c.sessions].map(f => {
    const values = shown(f.values);
    return {
      key: f.field,
      label: FIELD_LABELS[f.field] ?? f.name ?? sessionName(p, f.field),
      status: f.status,
      values,
      divergence: divergenceForField(f.field, f.status, values, divergences),
      origin: originLabel(origins[f.field]),
    };
  });
}

export function originLabel(origin: string | undefined | null): string | null {
  if (!origin) return null;
  if (origin === 'both') return 'Oficial + Gemini (Alta confiança)';
  if (origin.startsWith('official')) return 'Oficial';
  if (origin.startsWith('ai') || origin === 'gemini') return 'Gemini';
  return origin;
}

/**
 * The event the choice builds, field by field, as the API builds it from
 * the same choice: each field and each session comes from the source picked for it.
 */
export function preview(p: Proposal, choice: SourceChoice): EventSnapshot {
  const snapshot = (key: string) => sourcesOf(p).find(s => s.sourceKey === key)?.snapshot ?? EMPTY;
  const from = (field: string) => snapshot(chosenFor(choice, field));
  const sessions = sessionKeys(p).flatMap(key => sessionAt(from(key), key) ?? []);
  const circuit = choice.fields['circuit']
    ? from('circuit').circuit
    : (snapshot(choice.base).circuit ?? p.after?.circuit);
  return {
    name: choice.fields['name'] ? from('name').name : (p.after ?? snapshot(choice.base)).name,
    ...(circuit !== undefined && { circuit }),
    location: from('location').location,
    dateInitial: from('dateInitial').dateInitial,
    dateFinal: from('dateFinal').dateFinal,
    sessions: sessions.sort((a, b) => a.datetime.localeCompare(b.datetime)),
  };
}

export function approveFields(choice: SourceChoice): { sourceKey: string } | { merge: { base: string; fields: Record<string, string> } } {
  return Object.keys(choice.fields).length === 0
    ? { sourceKey: choice.base }
    : { merge: { base: choice.base, fields: { ...choice.fields } } };
}

/** `session:RACE#1` named as the first source that has it calls it. */
function sessionName(p: Proposal, field: string): string {
  return sourcesOf(p).map(s => s.snapshot && sessionAt(s.snapshot, field)).find(Boolean)?.name ?? field;
}

/** Every `session:TYPE#n` any source has. */
function sessionKeys(p: Proposal): string[] {
  const keys = sourcesOf(p).flatMap(s => {
    const seen: Record<string, number> = {};
    return (s.snapshot?.sessions ?? []).map(x => `${SESSION}${x.type}#${(seen[x.type] = (seen[x.type] ?? 0) + 1)}`);
  });
  return [...new Set(keys)];
}

/** The `n`th session of a type, for `session:RACE#1`. */
function sessionAt(snapshot: EventSnapshot, field: string): SessionSnapshot | undefined {
  const [type, n] = field.slice(SESSION.length).split('#');
  return snapshot.sessions.filter(s => s.type === type)[Number(n) - 1];
}

function shown(values: Record<string, string | null>): Record<string, string | null> {
  return Object.fromEntries(Object.entries(values).map(([k, v]) => [k, v && format(v)]));
}

function divergenceForField(
  field: string,
  status: CompareStatus,
  values: Record<string, string | null>,
  divergences: string[],
): string | null {
  const prefix = `${field}:`;
  const listed = divergences.find(entry => entry.startsWith(prefix));
  if (listed) return listed.slice(prefix.length).trim();
  if (status === 'AGREE') return null;
  const officialEntry = Object.entries(values).find(([k]) => k.startsWith('official'));
  const geminiEntry = Object.entries(values).find(([k]) => k.startsWith('ai') || k === 'gemini');
  if (officialEntry && geminiEntry && officialEntry[1] !== geminiEntry[1]) {
    return `oficial: ${officialEntry[1] ?? '—'} | gemini: ${geminiEntry[1] ?? '—'}`;
  }
  return null;
}

function format(value: string): string {
  if (/^\d{4}-\d{2}-\d{2}T/.test(value)) return sessionTime(value);
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value.split('-').reverse().join('/');
  return value;
}
