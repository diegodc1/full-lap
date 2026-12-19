import { PlatformType, SessionType } from './admin.model';
import { labelOf, SESSION_TYPES } from './admin-options';
import { RecordRow } from '../components/record-list/record-list.component';

export interface TransmissionChannel {
  id: string;
  name: string;
  platformType: PlatformType;
  url: string | null;
  color: string | null;
}

export interface TransmissionRule {
  id: string;
  categoryId: string;
  categoryName: string;
  seasonYear: number;
  sessionType: SessionType | null;
  transmissions: TransmissionChannel[];
  linkedSessions: number | null;
}

export interface TransmissionRuleRequest {
  categoryId: string;
  seasonYear: number;
  sessionType: SessionType | null;
  transmissionIds: string[];
}

export const ALL_SESSIONS_LABEL = 'Todas as sessões';

export const RULE_SESSION_OPTIONS: { value: SessionType | null; label: string }[] = [
  { value: null, label: ALL_SESSIONS_LABEL },
  ...SESSION_TYPES,
];

export const ruleScope = (rule: TransmissionRule): string =>
  rule.sessionType ? labelOf(SESSION_TYPES, rule.sessionType) : ALL_SESSIONS_LABEL;

export const ruleTitle = (rule: TransmissionRule): string => `${rule.categoryName} · ${rule.seasonYear}`;

export function ruleRow(rule: TransmissionRule): RecordRow {
  return {
    id: rule.id,
    title: ruleTitle(rule),
    subtitle: rule.transmissions.map(t => t.name).join(', '),
    tags: [{ label: ruleScope(rule), tone: rule.sessionType ? 'ok' : 'muted' }],
  };
}

/** What the toast after saving says: how many future sessions got a channel right away. */
export function linkedMessage(linked: number | null): string {
  if (!linked) return 'Nenhuma sessão futura precisou de vínculo novo.';
  return linked === 1 ? '1 sessão futura recebeu o canal.' : `${linked} sessões futuras receberam os canais.`;
}
