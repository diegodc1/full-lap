import { RaceWeekEventRes } from '../../../models/event.model';

/** A race of the week as `/events/week` returns it, with only the fields the pages read. */
export const raceWeekEvent = (name: string, raceAt: Date, category = 'Fórmula 1'): RaceWeekEventRes =>
  ({
    name,
    slug: name.toLowerCase().replace(/\s+/g, '-'),
    dateFinal: raceAt,
    country: 'Brasil',
    countryFlagCode: 'br',
    circuitName: 'Interlagos',
    category: { name: category, categoryShort: 'FORMULA1', imageUrl: null },
    sessions: [{ name: 'Corrida', sessionType: 'RACE', datetime: raceAt.toISOString() }],
  }) as unknown as RaceWeekEventRes;
