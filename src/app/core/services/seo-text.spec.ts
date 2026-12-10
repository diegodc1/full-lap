import { categoryDescription, categoryTitle, circuitDescription, circuitTitle, dateRange, raceDescription, raceTitle } from './seo-text';

describe('seo-text', () => {
  const interlagos = { name: 'Autódromo José Carlos Pace', city: 'São Paulo', country: 'Brasil', length: 4.309, qtdCurves: 15, yearInauguration: 1940 };

  it('builds a descriptive race title with year, category and circuit', () => {
    const race = { name: 'GP de São Paulo', season: { year: 2027 }, category: { name: 'Fórmula 1' }, circuit: interlagos };
    expect(raceTitle(race)).toBe('GP de São Paulo 2027 de Fórmula 1 em Autódromo José Carlos Pace: horários e programação | FullLap');
  });

  it('falls back to the city when the race has no circuit and keeps a year already in the name', () => {
    expect(raceTitle({ name: 'GP 2027', city: 'Sakhir', season: { year: 2027 } })).toBe('GP 2027 em Sakhir: horários e programação | FullLap');
  });

  it('describes the race with dates and place', () => {
    const text = raceDescription({ name: 'GP de São Paulo', dateInitial: '2027-11-05', dateFinal: '2027-11-07', category: { name: 'Fórmula 1' }, circuit: interlagos });
    expect(text).toBe('Horários dos treinos, classificação e corrida do GP de São Paulo 2027 de Fórmula 1, 5 a 7 de novembro de 2027, em Autódromo José Carlos Pace, São Paulo, Brasil. Veja onde assistir ao vivo no FullLap.');
  });

  it('builds circuit title and description with facts', () => {
    expect(circuitTitle(interlagos)).toBe('Autódromo José Carlos Pace (São Paulo, Brasil): traçado, recorde e próximas corridas | FullLap');
    expect(circuitDescription(interlagos)).toContain('4,309 km, 15 curvas, inaugurado em 1940');
  });

  it('omits missing circuit facts', () => {
    expect(circuitDescription({ name: 'Pista' })).toBe('Pista. Veja o traçado, o recorde da volta, os últimos vencedores e as próximas corridas no circuito.');
  });

  it('builds category title and description', () => {
    expect(categoryTitle({ name: 'Stock Car' })).toBe('Stock Car: calendário, horários das corridas e onde assistir | FullLap');
    expect(categoryDescription({ name: 'Stock Car' })).toContain('Calendário completo da Stock Car');
  });

  it('formats date ranges in Portuguese', () => {
    expect(dateRange('2027-03-12', '2027-03-14')).toBe('12 a 14 de março de 2027');
    expect(dateRange('2027-03-14', null)).toBe('14 de março de 2027');
  });
});
