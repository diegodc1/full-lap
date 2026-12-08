import { StandingDrivers } from '../../../models/standing-drivers.model';
import { StandingEntry, StandingTable } from '../../../models/standing-entry.model';
import { Source, sourceOf } from '../../../utils/source.utils';

export type StandingTab = 'drivers' | StandingTable;

export interface StandingLine {
  position: number;
  name: string;
  detail?: string;
  points: number | null;
}

export interface Table {
  rows: StandingLine[];
  source: Source | null;
}

export type Tables = Record<StandingTab, Table>;

export const TAB_LABELS: Record<StandingTab, { tab: string; column: string }> = {
  drivers: { tab: 'Pilotos', column: 'Piloto' },
  teams: { tab: 'Equipes', column: 'Equipe' },
  manufacturers: { tab: 'Montadoras', column: 'Montadora' },
};

const TAB_ORDER: StandingTab[] = ['drivers', 'teams', 'manufacturers'];

export const EMPTY_TABLE: Table = { rows: [], source: null };

export const emptyTables = (): Tables => ({ drivers: EMPTY_TABLE, teams: EMPTY_TABLE, manufacturers: EMPTY_TABLE });

export function driversTable(rows: StandingDrivers[]): Table {
  return {
    rows: rows.map(r => ({ position: r.position, name: r.driverName, detail: teamOf(r.teamName), points: r.points })),
    source: sourceOf(rows),
  };
}

export function entriesTable(rows: StandingEntry[]): Table {
  return { rows: rows.map(r => ({ position: r.position, name: r.name, points: r.points })), source: sourceOf(rows) };
}

/** Drivers always have a tab; teams and manufacturers only when the category publishes them. */
export function visibleTabs(tables: Tables): StandingTab[] {
  return TAB_ORDER.filter(tab => tab === 'drivers' || tables[tab].rows.length > 0);
}

const teamOf = (team: string | null | undefined) => (team && team !== 'N/A' ? team : undefined);
