const monthShort = new Intl.DateTimeFormat('pt-BR', { month: 'short' });
const monthLong = new Intl.DateTimeFormat('pt-BR', { month: 'long' });
const weekdayLong = new Intl.DateTimeFormat('pt-BR', { weekday: 'long' });

const twoDigits = (n: number) => n.toString().padStart(2, '0');

/** Formats only the part asked for: the list pages call this for every race on screen. */
export function formatDateInfo(
  date: string,
  type: 'day' | 'month' | 'monthLong' | 'weekday' | 'year' | 'full' | 'dayMonthLong'
): string {
  if (date == null) return '';
  const d = new Date(date.includes('T') ? date : `${date}T12:00:00`);
  // Intl.DateTimeFormat.format throws on an invalid date; one bad race must not break the whole list.
  if (isNaN(d.getTime())) return '';
  const day = twoDigits(d.getDate());

  switch (type) {
    case 'day':
      return day;
    case 'dayMonthLong':
      return `${day} de ${monthLong.format(d)}`;
    case 'month':
      return monthShort.format(d).toUpperCase();
    case 'monthLong':
      return monthLong.format(d).toUpperCase();
    case 'weekday': {
      const weekday = weekdayLong.format(d);
      return weekday.charAt(0).toUpperCase() + weekday.slice(1);
    }
    case 'year':
      return d.getFullYear().toString();
    case 'full':
      return `${day}/${twoDigits(d.getMonth() + 1)}/${d.getFullYear()}`;
    default:
      return '';
  }
}


const isoDay = (d: Date): string =>
  [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-');

/** True once the given day (YYYY-MM-DD, local time) is over. */
export function isPastDay(isoDate: string | null | undefined, now = new Date()): boolean {
  return !!isoDate && isoDate.slice(0, 10) < isoDay(now);
}

export function formatTime(date: string): string {
  const d = new Date(date);
  if (isNaN(d.getTime())) return '';
  const hours = d.getHours().toString().padStart(2, '0');
  const minutes = d.getMinutes().toString().padStart(2, '0');
  const dateFormated = `${hours}:${minutes}`
  
  if (dateFormated === "00:00") {
    return ""
  }
  return dateFormated;
}
export function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const parts = [
    [Math.floor(total / 86400), 'd'],
    [Math.floor(total / 3600) % 24, 'h'],
    [Math.floor(total / 60) % 60, 'm'],
    [total % 60, 's']
  ] as const;
  const first = parts.findIndex(([value]) => value > 0);
  return parts.slice(first < 0 ? 3 : Math.min(first, 2)).map(([value, unit]) => `${value}${unit}`).join(' ');
}

export function formatWeekRange(start: Date, end: Date): string {
  const day = (d: Date) => d.getDate().toString().padStart(2, '0');
  const month = (d: Date) => d.toLocaleString('pt-BR', { month: 'long' });
  const sameYear = start.getFullYear() === end.getFullYear();
  const sameMonth = sameYear && start.getMonth() === end.getMonth();
  const from = sameMonth ? day(start)
    : sameYear ? `${day(start)} de ${month(start)}`
    : `${day(start)} de ${month(start)} de ${start.getFullYear()}`;
  return `${from} a ${day(end)} de ${month(end)} de ${end.getFullYear()}`;
}
