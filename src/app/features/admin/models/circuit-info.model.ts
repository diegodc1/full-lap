import { HttpErrorResponse } from '@angular/common/http';
import { circuitImageUrl } from '../../../utils/circuit-image.utils';
import { Circuit } from '../../../models/circuit.model';
import { httpsUrl, Source } from '../../../utils/source.utils';

export const WIKIDATA_ID = /^Q\d+$/;

export type CircuitInfoField =
  | 'CITY' | 'LATITUDE' | 'LONGITUDE' | 'LENGTH' | 'YEAR_INAUGURATION' | 'QTD_CURVES'
  | 'LAP_RECORD_TIME' | 'LAP_RECORD_DRIVER' | 'LAP_RECORD_YEAR' | 'LAP_RECORD_CATEGORY' | 'WINNERS' | 'PHOTO' | 'LAYOUT';

export const FIELD_LABELS: Record<CircuitInfoField, string> = {
  CITY: 'Cidade',
  LATITUDE: 'Latitude',
  LONGITUDE: 'Longitude',
  LENGTH: 'Extensão (km)',
  YEAR_INAUGURATION: 'Inauguração',
  QTD_CURVES: 'Curvas',
  LAP_RECORD_TIME: 'Recorde: tempo',
  LAP_RECORD_DRIVER: 'Recorde: piloto',
  LAP_RECORD_YEAR: 'Recorde: ano',
  LAP_RECORD_CATEGORY: 'Recorde: categoria',
  WINNERS: 'Vencedores',
  PHOTO: 'Foto',
  LAYOUT: 'Traçado',
};

export interface WikidataCandidate {
  id: string;
  label: string | null;
  description: string | null;
}

export interface CommonsImage {
  downloadUrl: string | null;
  pageUrl: string | null;
  credit: string | null;
  license: string | null;
}

export interface CircuitFieldChange {
  field: CircuitInfoField;
  before: string | null;
  after: string | null;
  sourceName: string | null;
  sourceUrl: string | null;
  image: CommonsImage | null;
}

export interface CircuitProposal {
  id: string;
  circuitId: string;
  circuitName: string;
  wikidataId: string | null;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'SUPERSEDED';
  createdAt: string;
  decidedAt: string | null;
  changes: CircuitFieldChange[];
  warnings?: string[] | null;
}

export interface CircuitInfoRun {
  running: boolean;
  startedAt: string | null;
  finishedAt: string | null;
  total: number;
  processed: number;
  proposalsCreated: number;
  unchanged: number;
  alreadyPending: number;
  alreadyDecided: number;
  failed: number;
  warnings: string[];
}

/** What the admin picked for one proposal: reject it, or approve all of it or only the fields listed. */
export interface CircuitDecision {
  decision: 'APPROVE' | 'REJECT';
  fields: CircuitInfoField[] | null;
}

export const wikidataPage = (id: string | null | undefined): string | null =>
  id && WIKIDATA_ID.test(id) ? `https://www.wikidata.org/wiki/${id}` : null;

const plural = (n: number, one: string, many: string): string => (n ? `${n} ${n === 1 ? one : many}` : '');

export function runSummary(r: CircuitInfoRun): string {
  const parts = [
    plural(r.proposalsCreated, 'proposta nova', 'propostas novas'),
    plural(r.unchanged, 'circuito sem mudança', 'circuitos sem mudança'),
    plural(r.alreadyPending, 'já pendente', 'já pendentes'),
    plural(r.alreadyDecided, 'já decidido', 'já decididos'),
    plural(r.failed, 'falha', 'falhas'),
  ].filter(Boolean);
  return parts.length ? `${parts.join(', ')}.` : 'Nenhum circuito lido.';
}

/** The reason the API gave, such as which field it refused. */
export function apiMessage(err: HttpErrorResponse): string | null {
  const message = (err.error as { message?: unknown } | null)?.message;
  return typeof message === 'string' && message.trim() ? message.trim() : null;
}

/** Fields to send on approval: null approves the whole proposal. */
export function approvedFields(all: CircuitInfoField[], kept: ReadonlySet<CircuitInfoField>): CircuitInfoField[] | null {
  const fields = all.filter(f => kept.has(f));
  return fields.length === all.length ? null : fields;
}

export interface ProposedImage {
  src: string;
  credit: string | null;
  license: string | null;
  pageUrl: string | null;
}

/** One field of a proposal as the card shows it, with every link and image already checked. */
export interface ChangeRow {
  field: CircuitInfoField;
  label: string;
  before: string | null;
  after: string | null;
  source: Source | null;
  beforeImage: string | null;
  beforePage: string | null;
  afterImage: ProposedImage | null;
  beforeList: string[] | null;
  afterList: string[] | null;
}

export type CurrentImages = Pick<Circuit, 'photoUrl' | 'layoutImageUrl'>;

const IMAGE_FIELDS: ReadonlySet<CircuitInfoField> = new Set(['PHOTO', 'LAYOUT']);

/** The API sends the Commons page as before for images, so the image itself comes from the circuit. */
function currentImage(field: CircuitInfoField, circuit: CurrentImages | null): string | null {
  return circuitImageUrl(field === 'PHOTO' ? circuit?.photoUrl : circuit?.layoutImageUrl);
}

function proposedImage(image: CommonsImage | null): ProposedImage | null {
  const src = httpsUrl(image?.downloadUrl);
  return src ? { src, credit: image!.credit, license: image!.license, pageUrl: httpsUrl(image!.pageUrl) } : null;
}

function changeSource(c: CircuitFieldChange): Source | null {
  const url = httpsUrl(c.sourceUrl);
  return url ? { name: c.sourceName?.trim() || new URL(url).hostname, url } : null;
}

/** A WINNERS value is one "year|category|driver|url" line per winner; the card shows it without the URL. */
export function winnerLines(value: string | null): string[] {
  return (value ?? '').split(/\r?\n/)
    .map(line => line.split('|').slice(0, 3).map(part => part.trim()).filter(Boolean).join(' · '))
    .filter(Boolean);
}

export const verifierWarnings = (p: CircuitProposal): string[] =>
  (p.warnings ?? []).map(w => w?.trim()).filter((w): w is string => !!w);

export function changeRows(changes: CircuitFieldChange[], circuit: CurrentImages | null = null): ChangeRow[] {
  return changes.map(c => {
    const image = IMAGE_FIELDS.has(c.field);
    const list = c.field === 'WINNERS';
    return {
      field: c.field,
      label: FIELD_LABELS[c.field] ?? c.field,
      before: image || list ? null : c.before,
      after: image || list ? null : c.after,
      source: changeSource(c),
      beforeImage: image ? currentImage(c.field, circuit) : null,
      beforePage: image ? httpsUrl(c.before) : null,
      afterImage: image ? proposedImage(c.image) : null,
      beforeList: list ? winnerLines(c.before) : null,
      afterList: list ? winnerLines(c.after) : null,
    };
  });
}
