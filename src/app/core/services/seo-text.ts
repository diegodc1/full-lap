// Same texts as api/seo.ts, which writes them into the HTML for crawlers; api-tests/seo.test.ts checks they match.

export interface SeoCategory {
  name?: string | null;
}

export interface SeoCircuit {
  name?: string | null;
  description?: string | null;
  city?: string | null;
  country?: string | null;
  length?: number | null;
  qtdCurves?: number | null;
  yearInauguration?: number | null;
}

export interface SeoRace {
  name?: string | null;
  description?: string | null;
  dateInitial?: string | null;
  dateFinal?: string | null;
  city?: string | null;
  country?: string | null;
  season?: { year?: number | null } | null;
  category?: SeoCategory | null;
  circuit?: SeoCircuit | null;
}

export interface PageText {
  title: string;
  description: string;
}

const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

export const HOME_PAGE: PageText = {
  title: 'FullLap - Acompanhe a Fórmula 1, Stock Car e as principais categorias do mundo',
  description: 'Calendário das principais categorias do automobilismo: horários de treinos, classificação e corridas de Fórmula 1, Stock Car, IndyCar, MotoGP e mais, e onde assistir ao vivo.',
};

export const LIST_PAGES = {
  categories: {
    title: 'Categorias do automobilismo: F1, Stock Car, IndyCar, MotoGP e mais | FullLap',
    description: 'Todas as categorias do automobilismo em um só lugar: Fórmula 1, Stock Car, IndyCar, MotoGP, WEC, Nascar Brasil e mais. Calendário, horários e onde assistir.',
  },
  circuits: {
    title: 'Circuitos e autódromos do automobilismo: traçados e recordes | FullLap',
    description: 'Conheça os circuitos e autódromos do Brasil e do mundo: traçado, extensão, número de curvas, recorde da volta e as próximas corridas em cada pista.',
  },
  calendar: {
    title: 'Calendário do automobilismo: datas e horários das corridas | FullLap',
    description: 'Calendário completo das corridas de Fórmula 1, Stock Car, IndyCar, MotoGP e outras categorias, com datas, horários de Brasília e onde assistir ao vivo.',
  },
  'all-races': {
    title: 'Corridas da semana: horários de todas as categorias | FullLap',
    description: 'Todas as corridas desta semana no automobilismo: Fórmula 1, Stock Car, MotoGP e mais, com horários de Brasília, circuitos e onde assistir ao vivo.',
  },
  map: {
    title: 'Mapa do automobilismo: circuitos, corridas e categorias | FullLap',
    description: 'Explore no mapa os circuitos, autódromos, etapas da temporada e países ou estados de cada categoria do automobilismo no FullLap.',
  },
} satisfies Record<string, PageText>;

export const NOT_FOUND_PAGE: PageText = {
  title: 'Página não encontrada | FullLap',
  description: 'A página que você procurou não existe no FullLap.',
};

export function raceTitle(race: SeoRace): string {
  const name = withYear(raceName(race), raceYear(race));
  const category = race.category?.name ? ` de ${race.category.name}` : '';
  const place = racePlace(race);
  return `${name}${category}${place ? ` em ${place}` : ''}: horários e programação | FullLap`;
}

export function raceDescription(race: SeoRace): string {
  const dates = dateRange(race.dateInitial, race.dateFinal);
  const where = distinct([race.circuit?.name, race.city || race.circuit?.city, race.country || race.circuit?.country]);
  const category = race.category?.name ? ` de ${race.category.name}` : '';
  return clip(`Horários dos treinos, classificação e corrida do ${withYear(raceName(race), raceYear(race))}${category}${dates ? `, ${dates}` : ''}${where.length ? `, em ${where.join(', ')}` : ''}. Veja onde assistir ao vivo no FullLap.`);
}

export function circuitTitle(circuit: SeoCircuit): string {
  const place = circuitPlace(circuit);
  return `${circuitName(circuit)}${place ? `, ${place}` : ''}: traçado, recorde e próximas corridas | FullLap`;
}

export function circuitDescription(circuit: SeoCircuit): string {
  const facts = [
    isFiniteNumber(circuit.length) ? `${circuit.length.toLocaleString('pt-BR', { maximumFractionDigits: 3 })} km` : '',
    isFiniteNumber(circuit.qtdCurves) ? `${circuit.qtdCurves} curvas` : '',
    isFiniteNumber(circuit.yearInauguration) ? `inaugurado em ${circuit.yearInauguration}` : '',
  ].filter(Boolean);
  const place = circuitPlace(circuit);
  return clip(`${circuitName(circuit)}${place ? `, ${place}` : ''}${facts.length ? `: ${facts.join(', ')}` : ''}. Veja o traçado, o recorde da volta, os últimos vencedores e as próximas corridas no circuito.`);
}

export function categoryTitle(category: SeoCategory): string {
  return `${category.name}: calendário, horários das corridas e onde assistir | FullLap`;
}

export function categoryDescription(category: SeoCategory): string {
  return clip(`Calendário completo da ${category.name}: datas e horários de treinos, classificação e corridas, onde assistir ao vivo, classificação do campeonato e notícias.`);
}

export function dateRange(start: string | null | undefined, end: string | null | undefined): string {
  const from = isoDate(start);
  const to = isoDate(end) ?? from;
  if (!from || !to) return '';
  const [fy, fm, fd] = from.split('-').map(Number);
  const [ty, tm, td] = to.split('-').map(Number);
  if (from === to) return `${td} de ${MONTHS[tm - 1]} de ${ty}`;
  if (fy === ty && fm === tm) return `${fd} a ${td} de ${MONTHS[tm - 1]} de ${ty}`;
  if (fy === ty) return `${fd} de ${MONTHS[fm - 1]} a ${td} de ${MONTHS[tm - 1]} de ${ty}`;
  return `${fd} de ${MONTHS[fm - 1]} de ${fy} a ${td} de ${MONTHS[tm - 1]} de ${ty}`;
}

function raceName(race: { name?: string | null; description?: string | null }): string {
  return race.description?.trim() || race.name?.trim() || '';
}

function circuitName(circuit: { name?: string | null; description?: string | null }): string {
  return circuit.description?.trim() || circuit.name?.trim() || '';
}

function racePlace(race: SeoRace): string {
  return race.circuit?.name || race.city || race.circuit?.city || '';
}

function raceYear(race: SeoRace): number | undefined {
  return race.season?.year ?? (Number(isoDate(race.dateInitial)?.slice(0, 4)) || undefined);
}

function withYear(name: string, year: number | undefined): string {
  return year && !name.includes(String(year)) ? `${name} ${year}` : name;
}

function circuitPlace(circuit: SeoCircuit): string {
  return distinct([circuit.city, circuit.country]).join(', ');
}

function isoDate(value: string | null | undefined): string | undefined {
  return value && /^\d{4}-\d{2}-\d{2}/.test(value) ? value.slice(0, 10) : undefined;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function distinct(parts: (string | null | undefined)[]): string[] {
  return [...new Set(parts.filter((part): part is string => Boolean(part)))];
}

function clip(text: string, max = 300): string {
  return text.length <= max ? text : `${text.slice(0, max - 1).trimEnd()}…`;
}
