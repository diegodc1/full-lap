const FIRST_PUBLIC_SEASON_YEAR = 2025;

export interface SeasonOption {
  label: string;
  value: number;
}

export function currentSeasonYear(now = new Date()): number {
  return now.getFullYear();
}

export function buildSeasonOptions(now = new Date()): SeasonOption[] {
  const last = Math.max(FIRST_PUBLIC_SEASON_YEAR, currentSeasonYear(now) + 1);
  const options: SeasonOption[] = [];
  for (let year = FIRST_PUBLIC_SEASON_YEAR; year <= last; year++) {
    options.push({ label: String(year), value: year });
  }
  return options;
}
