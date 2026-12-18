import { SessionSnapshot, SourceZone } from './import.model';
import { BRASILIA, previewRows, recalculated, toBrasilia, zoneLabel, zoneOf, zoneOptions } from './source-zone';
import { twoSourceProposal } from '../testing/source-proposal';

const uncertain: SourceZone = { id: 'Asia/Bangkok', certainty: 'UNCERTAIN', trackZoneId: 'Asia/Bangkok' };
const session = (sourceLocal: string, datetime = ''): SessionSnapshot => ({ name: 'Corrida', type: 'RACE', datetime, sourceLocal });

describe('source zone', () => {
  it('a source already in Brasília keeps its time', () => {
    expect(toBrasilia('2027-03-07T05:00:00', BRASILIA)).toBe('2027-03-07T05:00:00');
  });

  it('converts UTC and a circuit zone to Brasília', () => {
    expect(toBrasilia('2027-03-07T08:00:00', 'UTC')).toBe('2027-03-07T05:00:00');
    expect(toBrasilia('2027-03-07T15:00:00', 'Asia/Bangkok')).toBe('2027-03-07T05:00:00');
  });

  it('can move the session to the previous day', () => {
    expect(toBrasilia('2027-03-07T02:00:00', 'Asia/Bangkok')).toBe('2027-03-06T16:00:00');
  });

  it('follows daylight saving by the session date', () => {
    expect(toBrasilia('2027-04-02T12:30:00', 'Australia/Melbourne')).toBe('2027-04-01T22:30:00');
    expect(toBrasilia('2027-04-04T15:00:00', 'Australia/Melbourne')).toBe('2027-04-04T02:00:00');
  });

  it('accepts a fixed offset as the zone', () => {
    expect(toBrasilia('2027-03-07T15:00:00', '+07:00')).toBe('2027-03-07T05:00:00');
  });

  it('recalculates only sessions that have a source time', () => {
    const kept: SessionSnapshot = { name: 'Treino', type: 'PRACTICE', datetime: '2027-03-05T02:00:00' };
    const result = recalculated([session('2027-03-07T15:00:00', '2027-03-07T05:00:00'), kept], 'UTC');
    expect(result[0].datetime).toBe('2027-03-07T12:00:00');
    expect(result[1]).toBe(kept);
  });

  it('previews each session as the source shows it and in Brasília', () => {
    expect(previewRows([session('2027-03-07T15:00:00')], 'UTC')).toEqual([
      { name: 'Corrida', source: '07/03 15:00', brasilia: '07/03 12:00' },
    ]);
  });

  it('labels the zones', () => {
    expect(zoneLabel(BRASILIA)).toBe('Horário de Brasília');
    expect(zoneLabel('UTC')).toBe('UTC');
    expect(zoneLabel('+07:00')).toBe('UTC+07:00');
    expect(zoneLabel('Asia/Tokyo')).toBe('Asia/Tokyo');
    expect(zoneLabel(null)).toBe('desconhecido');
  });

  it('lists Brasília, UTC and the circuit zone first, with no repeats', () => {
    const options = zoneOptions(uncertain, ['Asia/Bangkok', 'Asia/Tokyo', 'UTC']);
    expect(options.map(o => o.id)).toEqual([BRASILIA, 'UTC', 'Asia/Bangkok', 'Asia/Tokyo']);
    expect(options[2].label).toBe('Fuso do circuito (Asia/Bangkok)');
  });

  it('keeps a guess that is not an IANA zone selectable', () => {
    const options = zoneOptions({ id: '+07:00', certainty: 'UNCERTAIN', trackZoneId: null }, ['Asia/Tokyo']);
    expect(options.map(o => o.id)).toContain('+07:00');
  });

  it('finds the zone of the proposal or of its single source', () => {
    const p = twoSourceProposal();
    expect(zoneOf(p)).toBeNull();
    expect(zoneOf({ ...p, after: { ...p.sources![0].snapshot!, sourceZone: uncertain } })).toBe(uncertain);
    expect(zoneOf({ ...p, sources: [{ ...p.sources![0], snapshot: { ...p.sources![0].snapshot!, sourceZone: uncertain } }] })).toBe(uncertain);
  });
});
