import { AdminCircuit } from '../models/admin.model';
import { CircuitPhotoOption, CircuitPhotoProposal } from '../models/circuit-photo.model';

export const photoOption = (fileName: string): CircuitPhotoOption => ({
  fileName,
  imageUrl: `https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/${fileName}/1600px-${fileName}`,
  credit: 'Fulano',
  license: 'CC BY-SA 4.0',
  sourceUrl: `https://commons.wikimedia.org/wiki/File:${fileName}`,
});

export const PHOTO_PROPOSAL: CircuitPhotoProposal = {
  id: 'p1',
  circuitId: 'c1',
  circuitName: 'Circuito de Interlagos',
  currentPhoto: {
    url: 'https://x.supabase.co/storage/v1/object/public/b/circuits/photos/old.jpg',
    credit: 'Boaventuravinicius',
    license: 'CC BY-SA 4.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Atual.jpg',
  },
  options: [photoOption('A.jpg'), photoOption('B.jpg'), photoOption('C.jpg')],
  createdAt: '2026-12-17T12:00:00Z',
};

export const NO_PHOTO_PROPOSAL: CircuitPhotoProposal = {
  ...PHOTO_PROPOSAL,
  id: 'p2',
  circuitId: 'c2',
  circuitName: 'Circuito Internacional de Xangai',
  currentPhoto: null,
};

export const adminCircuit = (id: string, name: string, photoUrl: string | null = null): AdminCircuit => ({
  id, name, photoUrl, description: null, length: null, yearInauguration: null, qtdCurves: null, country: null, pathImage: null,
} as AdminCircuit);
