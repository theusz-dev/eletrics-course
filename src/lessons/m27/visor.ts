/** A bench instrument's display: always the same number of decimals ("0,250 A"). */
const cache = new Map<number, Intl.NumberFormat>();

export function display(value: number, decimals: number): string {
  let f = cache.get(decimals);
  if (!f) {
    f = new Intl.NumberFormat('pt-BR', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
    cache.set(decimals, f);
  }
  return f.format(Math.abs(value) < 10 ** -decimals / 2 ? 0 : value);
}
