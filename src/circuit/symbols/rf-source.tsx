import { formatSI } from '../format';
import { defineSymbol, num } from './_kit';

const SIGNALS: Record<string, string> = {
  portadora: 'portadora',
  am: 'AM',
  fm: 'FM',
  estacoes: '3 estações AM',
};

/** Radio signal from an antenna: circle with a modulated wave inside. */
export default defineSymbol({
  type: 'rf-source',
  body: 26,
  half: 13,
  draw: () => (
    <>
      <circle r={12} className="sym-body" />
      <path d="M-8 0C-7 -6 -6 -6 -5 0S-3 6 -2 0 0 -9 1 0 3 9 4 0 6 -6 7 0" />
    </>
  ),
  value: (p) => {
    const kind = SIGNALS[String(p.signal)] ?? 'AM';
    const level = `${formatSI(num(p.amplitude, 0.5), 'V')} pico`;
    return p.signal === 'estacoes'
      ? `${level} · ${kind}`
      : `${level} · ${kind} ${formatSI(num(p.frequency, 1e6), 'Hz')}`;
  },
});
