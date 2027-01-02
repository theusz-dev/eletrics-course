/**
 * The ring buffer of lesson 37.8 drawn as a ring: eight slices, the write
 * index outside and the read index inside. The indices only grow, so the
 * hands always turn forward and the wrap from 7 to 0 is just one more step.
 * The list of cells below says the same to screen readers.
 */
import type { Ring } from './fila';

const C = 130;
const OUT = 92;
const IN = 52;

const polar = (r: number, deg: number): string => {
  const a = ((deg - 90) * Math.PI) / 180;
  return `${(C + r * Math.cos(a)).toFixed(2)} ${(C + r * Math.sin(a)).toFixed(2)}`;
};

function slice(i: number, n: number): string {
  const step = 360 / n;
  const a = i * step - step / 2 + 1.5;
  const b = i * step + step / 2 - 1.5;
  return `M${polar(OUT, a)} A${OUT} ${OUT} 0 0 1 ${polar(OUT, b)} L${polar(IN, b)} A${IN} ${IN} 0 0 0 ${polar(IN, a)} Z`;
}

export default function FilaEmAnel({ r, show }: { r: Ring; show: (b: number) => string }) {
  const step = 360 / r.size;
  const used = r.escrita - r.leitura;
  return (
    <svg className="m37__anel" viewBox="0 0 260 260" aria-hidden="true">
      {r.data.map((b, i) => {
        const [x, y] = polar((OUT + IN) / 2, i * step).split(' ');
        const [nx, ny] = polar(OUT - 8, i * step + step / 2 - 9).split(' ');
        return (
          <g key={i} className={b === null ? undefined : 'm37__anel-cheia'}>
            <path d={slice(i, r.size)} />
            <text x={x} y={y} className="m37__anel-byte">
              {b === null ? '' : show(b)}
            </text>
            <text x={nx} y={ny} className="m37__anel-indice">
              {i}
            </text>
          </g>
        );
      })}
      <g className="m37__ponteiro" style={{ transform: `rotate(${r.escrita * step}deg)` }}>
        <path className="m37__ponteiro-e" d="M130 35 l-9 -15 h18 z" />
      </g>
      <g className="m37__ponteiro" style={{ transform: `rotate(${r.leitura * step}deg)` }}>
        <path className="m37__ponteiro-l" d="M130 80 l-8 14 h16 z" />
      </g>
      <text x={C} y={C - 3} className="m37__anel-total">
        {used}
      </text>
      <text x={C} y={C + 14} className="m37__anel-rotulo">
        de {r.size}
      </text>
    </svg>
  );
}
