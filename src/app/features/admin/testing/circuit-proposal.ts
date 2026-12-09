import { CircuitProposal } from '../models/circuit-info.model';

export const CIRCUIT_PROPOSAL: CircuitProposal = {
  id: 'p1',
  circuitId: 'c1',
  circuitName: 'Interlagos',
  wikidataId: 'Q171387',
  status: 'PENDING',
  createdAt: '2026-12-09T10:00:00Z',
  decidedAt: null,
  changes: [
    { field: 'CITY', before: 'Cidade Dutra', after: 'São Paulo', sourceName: 'Wikidata', sourceUrl: 'https://www.wikidata.org/wiki/Q171387', image: null },
    {
      field: 'LAYOUT', before: null, after: 'https://upload.wikimedia.org/l.png', sourceName: 'Commons', sourceUrl: 'https://commons.wikimedia.org/wiki/File:L.svg',
      image: { downloadUrl: 'https://upload.wikimedia.org/l.png', pageUrl: 'https://commons.wikimedia.org/wiki/File:L.svg', credit: 'Will', license: 'CC BY-SA 3.0' },
    },
  ],
};
