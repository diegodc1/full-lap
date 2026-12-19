import { PlatformType, SessionType } from './admin.model';
import { labelOf, PLATFORM_TYPES, SESSION_TYPES } from './admin-options';
import { TransmissionChannel } from './transmission-rule.model';
import { webUrl } from '../../../utils/source.utils';

export type ProposalStatus = 'PENDING' | 'APPROVED' | 'REJECTED';
export type ProposalOrigin = 'AI' | 'YOUTUBE';
export type Confidence = 'LOW' | 'MEDIUM' | 'HIGH';

export interface NewChannel {
  name: string;
  platformType: PlatformType;
  url: string | null;
}

export interface TransmissionProposal {
  id: string;
  status: ProposalStatus;
  origin: ProposalOrigin;
  confidence: Confidence;
  createdAt: string;
  session: { id: string; name: string; sessionType: SessionType; datetime: string };
  event: { id: string; name: string };
  category: { id: string; name: string };
  transmission: TransmissionChannel | null;
  newChannel: NewChannel | null;
  url: string | null;
  sourceUrl: string | null;
}

export const ORIGIN_LABELS: Record<ProposalOrigin, string> = { AI: 'IA', YOUTUBE: 'YouTube' };
export const ORIGIN_ICONS: Record<ProposalOrigin, string> = { AI: 'pi pi-sparkles', YOUTUBE: 'pi pi-youtube' };
export const CONFIDENCE_LABELS: Record<Confidence, string> = { LOW: 'Confiança baixa', MEDIUM: 'Confiança média', HIGH: 'Confiança alta' };

/** The card tone: green for a sure match, amber for a maybe, red for a guess. */
export const CONFIDENCE_TONES: Record<Confidence, 'new' | 'changed' | 'removed'> = { HIGH: 'new', MEDIUM: 'changed', LOW: 'removed' };

export interface ChannelView {
  name: string;
  platform: string;
  isNew: boolean;
  address: string | null;
}

export function channelView(p: TransmissionProposal): ChannelView {
  const channel = p.transmission ?? p.newChannel;
  return {
    name: channel?.name ?? '',
    platform: labelOf(PLATFORM_TYPES, channel?.platformType),
    isNew: !p.transmission,
    address: webUrl(channel?.url)?.href ?? null,
  };
}

export const sessionKind = (p: TransmissionProposal): string => labelOf(SESSION_TYPES, p.session.sessionType);

export const safeLink = (value: string | null | undefined): string | null => webUrl(value)?.href ?? null;

export const linkHost = (value: string | null | undefined): string => webUrl(value)?.hostname.replace(/^www\./, '') ?? '';
