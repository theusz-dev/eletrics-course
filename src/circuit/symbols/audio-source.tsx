import { formatSI } from '../format';
import { defineSymbol, num } from './_kit';

const SIGNALS: Record<string, string> = { melodia: 'melodia', voz: 'voz', bateria: 'bateria' };

/** Audio source: circle with an eighth note. */
export default defineSymbol({
  type: 'audio-source',
  body: 26,
  half: 13,
  draw: ({ rot, flip }) => (
    <>
      <circle r={12} className="sym-body" />
      {/* the note stays upright on screen */}
      <g transform={`scale(${flip ? -1 : 1} 1) rotate(${-rot})`}>
        <ellipse cx={-2} cy={5} rx={3} ry={2.2} className="sym-fill" />
        <path d="M0.8 5V-7C2 -4 5 -4 5 0" />
      </g>
    </>
  ),
  value: (p) => {
    const level = `${formatSI(num(p.amplitude, 1), 'V')} pico`;
    const clip = SIGNALS[String(p.signal)];
    return `${level} · ${clip ?? formatSI(num(p.frequency, 440), 'Hz')}`;
  },
});
