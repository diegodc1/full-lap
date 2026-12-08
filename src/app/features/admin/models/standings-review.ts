import { categoryLabel } from './import-labels';
import { StandingChange, StandingChangeType, StandingKind, StandingProposal, StandingsRunResult } from './standings.model';

export const KIND_LABELS: Record<StandingKind, string> = {
  DRIVERS: 'Pilotos',
  TEAMS: 'Equipes',
  MANUFACTURERS: 'Montadoras',
};

export const CHANGE_LABELS: Record<StandingChangeType, string> = {
  ADDED: 'Entra',
  REMOVED: 'Sai',
  CHANGED: 'Muda',
};

export interface StandingsGroup {
  category: string;
  label: string;
  proposals: StandingProposal[];
}

export interface DiffLine {
  type: StandingChangeType;
  name: string;
  position: string;
  team: string;
  points: string;
}

/** Proposals by category, in the order the categories are named. */
export function groupStandings(proposals: StandingProposal[]): StandingsGroup[] {
  const groups = new Map<string, StandingsGroup>();
  for (const p of proposals) {
    const group = groups.get(p.category) ?? { category: p.category, label: p.categoryName || categoryLabel(p.category), proposals: [] };
    group.proposals.push(p);
    groups.set(p.category, group);
  }
  return [...groups.values()].sort((a, b) => a.label.localeCompare(b.label, 'pt-BR'));
}

/** What changes in the table, from the top of the new table down; removed rows go last. */
export function diffLines(changes: StandingChange[]): DiffLine[] {
  return [...changes].sort((a, b) => rank(a) - rank(b)).map(c => ({
    type: c.type,
    name: c.name,
    position: cell(c.type, c.positionBefore, c.positionAfter),
    team: cell(c.type, c.teamBefore, c.teamAfter),
    points: cell(c.type, c.pointsBefore, c.pointsAfter),
  }));
}

export function unchangedCount(p: StandingProposal): number {
  return p.after.length - p.changes.filter(c => c.type !== 'REMOVED').length;
}

export function hasTeams(p: StandingProposal): boolean {
  return p.changes.some(c => c.teamBefore || c.teamAfter);
}

export function runSummary(r: StandingsRunResult): string {
  const parts = [
    plural(r.proposalsCreated, 'proposta nova', 'propostas novas'),
    plural(r.unchanged, 'tabela sem mudança', 'tabelas sem mudança'),
    plural(r.alreadyPending, 'já pendente', 'já pendentes'),
    plural(r.alreadyRejected, 'já rejeitada', 'já rejeitadas'),
  ].filter(Boolean);
  return parts.length ? `${parts.join(', ')}.` : 'Nenhuma tabela lida.';
}

export function decisionError(status: number): string {
  switch (status) {
    case 0:
      return 'Sem conexão com a API.';
    case 404:
      return 'Esta proposta não existe mais. A lista foi recarregada.';
    case 409:
      return 'A classificação salva mudou depois desta proposta, ou ela já foi decidida. Nada foi gravado: clique em "Buscar agora" para gerar uma proposta nova.';
    default:
      return 'Algo deu errado. Tente de novo.';
  }
}

function cell(type: StandingChangeType, before: string | number | null, after: string | number | null): string {
  if (type === 'ADDED') return show(after);
  if (type === 'REMOVED' || before === after) return show(before);
  return `${show(before)} → ${show(after)}`;
}

const show = (value: string | number | null) => (value === null || value === '' ? '—' : String(value));

const rank = (c: StandingChange) => (c.type === 'REMOVED' ? 1000 + (c.positionBefore ?? 0) : c.positionAfter ?? 999);

const plural = (n: number, one: string, many: string) => (n > 0 ? `${n} ${n === 1 ? one : many}` : '');
