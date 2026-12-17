import { ImageCredit } from '../../../utils/circuit-image.utils';
import { foldText } from '../../../utils/text.utils';
import { AdminCircuit } from './admin.model';

export interface CircuitPhotoOption {
  fileName: string;
  imageUrl: string;
  credit: string;
  license: string;
  sourceUrl: string;
}

export interface CurrentCircuitPhoto {
  url: string;
  credit: string | null;
  license: string | null;
  sourceUrl: string | null;
}

export interface CircuitPhotoProposal {
  id: string;
  circuitId: string;
  circuitName: string;
  currentPhoto: CurrentCircuitPhoto | null;
  options: CircuitPhotoOption[];
  createdAt: string;
}

export const optionCredit = (option: CircuitPhotoOption): ImageCredit =>
  ({ author: option.credit, license: option.license, authorUrl: option.sourceUrl });

export const currentCredit = (photo: CurrentCircuitPhoto): ImageCredit | null =>
  photo.credit && photo.license ? { author: photo.credit, license: photo.license, authorUrl: photo.sourceUrl } : null;

/** Circuits whose name has every word typed, accents and case aside, in name order. */
export function matchingCircuits(circuits: AdminCircuit[], query: string): AdminCircuit[] {
  const words = foldText(query).split(/\s+/).filter(Boolean);
  return circuits
    .filter(c => words.every(word => foldText(c.name).includes(word)))
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
}
