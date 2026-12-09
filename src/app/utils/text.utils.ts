/** Lower case without accents, so "sao paulo" finds "São Paulo". */
export const foldText = (value: string | null | undefined): string =>
  (value ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
