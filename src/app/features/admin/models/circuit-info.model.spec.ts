import { HttpErrorResponse } from '@angular/common/http';
import {
  apiMessage, approvedFields, changeRows, CircuitFieldChange, CircuitInfoRun, CircuitProposal, runSummary, verifierWarnings, wikidataPage,
  winnerLines,
} from './circuit-info.model';

const change = (over: Partial<CircuitFieldChange>): CircuitFieldChange =>
  ({ field: 'CITY', before: null, after: null, sourceName: null, sourceUrl: null, image: null, ...over });

describe('circuit info', () => {
  it('links only to a real Wikidata item', () => {
    expect(wikidataPage('Q171387')).toBe('https://www.wikidata.org/wiki/Q171387');
    expect(wikidataPage('javascript:alert(1)')).toBeNull();
    expect(wikidataPage(null)).toBeNull();
  });

  it('sends no field list when every field is kept', () => {
    expect(approvedFields(['CITY', 'PHOTO'], new Set(['CITY', 'PHOTO']))).toBeNull();
    expect(approvedFields(['CITY', 'PHOTO'], new Set(['PHOTO']))).toEqual(['PHOTO']);
  });

  it('reads the API reason only when it is text', () => {
    expect(apiMessage(new HttpErrorResponse({ status: 400, error: { message: ' Valor inválido para latitude ' } })))
      .toBe('Valor inválido para latitude');
    expect(apiMessage(new HttpErrorResponse({ status: 400, error: { message: 3 } }))).toBeNull();
    expect(apiMessage(new HttpErrorResponse({ status: 400, error: null }))).toBeNull();
  });

  it('summarizes a run', () => {
    const run = { proposalsCreated: 2, unchanged: 1, alreadyPending: 0, alreadyDecided: 0, failed: 1 } as CircuitInfoRun;
    expect(runSummary(run)).toBe('2 propostas novas, 1 circuito sem mudança, 1 falha.');
    expect(runSummary({ ...run, proposalsCreated: 0, unchanged: 0, failed: 0 })).toBe('Nenhum circuito lido.');
  });

  describe('changeRows', () => {
    it('shows a text field with its label and source', () => {
      const [row] = changeRows([change({ before: 'Cidade Dutra', after: 'São Paulo', sourceName: 'Wikidata', sourceUrl: 'https://www.wikidata.org/wiki/Q171387' })]);
      expect(row).toEqual(jasmine.objectContaining({ label: 'Cidade', before: 'Cidade Dutra', after: 'São Paulo', afterImage: null }));
      expect(row.source).toEqual({ name: 'Wikidata', url: 'https://www.wikidata.org/wiki/Q171387' });
    });

    it('never links to a source that is not a web address', () => {
      expect(changeRows([change({ sourceName: 'x', sourceUrl: 'javascript:alert(1)' })])[0].source).toBeNull();
    });

    it('links a source only over https', () => {
      expect(changeRows([change({ sourceName: 'x', sourceUrl: 'http://www.wikidata.org/wiki/Q1' })])[0].source).toBeNull();
    });

    it('previews an image only from https, with its credit', () => {
      const image = { downloadUrl: 'https://upload.wikimedia.org/a.png', pageUrl: 'https://commons.wikimedia.org/wiki/File:A.svg', credit: 'Will', license: 'CC BY-SA 3.0' };
      const [layout, photo] = changeRows([
        change({ field: 'LAYOUT', after: image.downloadUrl, image }),
        change({ field: 'PHOTO', image: { ...image, downloadUrl: 'http://upload.wikimedia.org/a.png' } }),
      ]);
      expect(layout.afterImage).toEqual({ src: image.downloadUrl, credit: 'Will', license: 'CC BY-SA 3.0', pageUrl: image.pageUrl });
      expect(layout.after).toBeNull();
      expect(photo.afterImage).toBeNull();
    });

    it('shows the circuit image as current and the Commons page the API sends as before as its link', () => {
      const circuit = { photoUrl: 'https://cdn.example.com/p.webp', layoutImageUrl: 'https://cdn.example.com/l.png' };
      const [layout, photo] = changeRows([
        change({ field: 'LAYOUT', before: 'https://commons.wikimedia.org/wiki/File:Old.svg' }),
        change({ field: 'PHOTO', before: 'https://commons.wikimedia.org/wiki/File:Old.jpg' }),
      ], circuit);
      expect(layout.beforeImage).toBe(circuit.layoutImageUrl);
      expect(layout.beforePage).toBe('https://commons.wikimedia.org/wiki/File:Old.svg');
      expect(photo.beforeImage).toBe(circuit.photoUrl);
      expect(photo.beforePage).toBe('https://commons.wikimedia.org/wiki/File:Old.jpg');
    });

    it('shows no current image while the circuit is unknown', () => {
      const [row] = changeRows([change({ field: 'PHOTO', before: 'https://commons.wikimedia.org/wiki/File:Old.jpg' })]);
      expect(row.beforeImage).toBeNull();
    });
  });

  it('shows each winner line as year, category and driver, without the Wikidata link', () => {
    expect(winnerLines('2024|Fórmula 1|Max Verstappen|https://www.wikidata.org/wiki/Q1\n2023|MotoGP|Pecco Bagnaia|https://www.wikidata.org/wiki/Q2'))
      .toEqual(['2024 · Fórmula 1 · Max Verstappen', '2023 · MotoGP · Pecco Bagnaia']);
    expect(winnerLines(null)).toEqual([]);
  });

  it('turns a WINNERS change into two lists instead of before and after text', () => {
    const [row] = changeRows([change({ field: 'WINNERS', before: null, after: '2024|Fórmula 1|Max Verstappen|https://www.wikidata.org/wiki/Q1' })]);
    expect(row.label).toBe('Vencedores');
    expect([row.before, row.after]).toEqual([null, null]);
    expect(row.beforeList).toEqual([]);
    expect(row.afterList).toEqual(['2024 · Fórmula 1 · Max Verstappen']);
    expect(changeRows([change({ after: 'São Paulo' })])[0].afterList).toBeNull();
  });

  it('keeps only verifier warnings with text, and none from an older API', () => {
    const p = { warnings: [' Extensão difere do artigo ', ''] } as CircuitProposal;
    expect(verifierWarnings(p)).toEqual(['Extensão difere do artigo']);
    expect(verifierWarnings({} as CircuitProposal)).toEqual([]);
  });
});
