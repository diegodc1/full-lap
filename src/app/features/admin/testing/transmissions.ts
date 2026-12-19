import { TransmissionProposal } from '../models/transmission-proposal.model';
import { TransmissionRule } from '../models/transmission-rule.model';

const band = { id: 't1', name: 'Band', platformType: 'TV', url: 'https://www.band.uol.com.br', color: '#0066ff' } as const;
const f1tv = { id: 't2', name: 'F1 TV', platformType: 'YOUTUBE', url: 'https://www.youtube.com/@Formula1', color: '#ff0000' } as const;

const session = { id: 's1', name: 'Corrida', sessionType: 'RACE', datetime: '2027-03-14T15:00:00' } as const;
const event = { id: 'e1', name: 'GP da Austrália' };
const category = { id: 'c1', name: 'Fórmula 1' };

export const RULE: TransmissionRule = {
  id: 'r1', categoryId: 'c1', categoryName: 'Fórmula 1', seasonYear: 2027, sessionType: 'RACE',
  transmissions: [band, f1tv], linkedSessions: 12,
};

export const RULE_ALL: TransmissionRule = {
  id: 'r2', categoryId: 'c1', categoryName: 'Fórmula 1', seasonYear: 2027, sessionType: null,
  transmissions: [band], linkedSessions: null,
};

const base = { status: 'PENDING', createdAt: '2027-03-01T09:00:00Z', session, event, category } as const;

export const AI_PROPOSAL: TransmissionProposal = {
  ...base, id: 'p1', origin: 'AI', confidence: 'MEDIUM', transmission: band, newChannel: null, url: null,
  sourceUrl: 'https://www.band.uol.com.br/esportes/f1',
};

export const YOUTUBE_PROPOSAL: TransmissionProposal = {
  ...base, id: 'p2', origin: 'YOUTUBE', confidence: 'HIGH', transmission: f1tv, newChannel: null,
  url: 'https://www.youtube.com/watch?v=abc123XYZ_-', sourceUrl: 'https://www.youtube.com/watch?v=abc123XYZ_-',
};

export const NEW_CHANNEL_PROPOSAL: TransmissionProposal = {
  ...base, id: 'p3', origin: 'AI', confidence: 'LOW', transmission: null,
  newChannel: { name: 'Canal Novo', platformType: 'INTERNET', url: 'https://canalnovo.com.br' }, url: null,
  sourceUrl: 'https://exemplo.com/onde-assistir',
};
