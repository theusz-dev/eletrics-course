/*
 * Lesson 53.1: the "Swiss cheese" model drawn. Six slices in a row, each with
 * its holes; while every slice has one on the line, the hazard goes through.
 * A slice that works has no hole there and stops it. Decorative: the widget
 * lists the same barriers in text.
 */
import { BARREIRAS } from './acidente';

const X0 = 116;
const STEP = 104;
const CY = 118;

/** Other holes of each slice, off the line of the hazard: [x, y, r]. */
const FUROS: [number, number, number][][] = [
  [
    [-22, -46, 9],
    [20, 42, 12],
    [-26, 36, 6],
  ],
  [
    [24, -38, 12],
    [-20, 48, 9],
  ],
  [
    [-24, -34, 8],
    [26, 30, 9],
    [6, -56, 7],
    [-16, 52, 10],
  ],
  [
    [20, -50, 9],
    [-26, 40, 11],
  ],
  [
    [-20, -48, 12],
    [24, 46, 8],
    [28, -22, 6],
  ],
  [
    [-26, -30, 7],
    [18, 50, 11],
    [16, -46, 8],
  ],
];

const circle = (x: number, y: number, r: number) =>
  `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
const SLICE = 'M-34 -76Q-44 -76 -44 -66V66Q-44 76 -34 76H34Q44 76 44 66V-66Q44 -76 34 -76Z';

export default function QueijoSuico({
  fechadas,
  destaque,
}: {
  fechadas: ReadonlySet<string>;
  destaque: string;
}) {
  const para = BARREIRAS.findIndex((b) => fechadas.has(b.id));
  const passa = para < 0;
  const x = (i: number) => X0 + i * STEP;
  return (
    <svg viewBox="0 0 760 236" className="m53__queijo" aria-hidden="true">
      <defs>
        <linearGradient id="m53-queijo" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffe08a" />
          <stop offset="1" stopColor="#f0b63c" />
        </linearGradient>
        <linearGradient id="m53-queijo-ok" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#a8e6bd" />
          <stop offset="1" stopColor="#4fb277" />
        </linearGradient>
      </defs>
      <g className="m53__perigo">
        <path d={`M14 ${CY + 17}L34 ${CY - 17}L54 ${CY + 17}Z`} />
        <text x="34" y={CY + 12} textAnchor="middle">
          !
        </text>
      </g>
      <path className="m53__raio" d={`M58 ${CY}H${x(0)}`} />
      {BARREIRAS.map((b, i) => {
        const ok = fechadas.has(b.id);
        const holes = [...FUROS[i]!, ...(ok ? [] : [[0, 0, 15] as [number, number, number]])];
        const d = SLICE + holes.map((h) => circle(...h)).join('');
        const alcanca = passa || i < para;
        return (
          <g key={b.id}>
            <g transform={`translate(${x(i)} ${CY}) skewY(14) scale(0.62 1)`}>
              {/* Thickness: the same outline, darker, behind. */}
              <path
                d={d}
                fillRule="evenodd"
                transform="translate(13 -3)"
                fill={ok ? '#2f7d50' : '#b97d1c'}
              />
              <path
                d={d}
                fillRule="evenodd"
                fill={ok ? 'url(#m53-queijo-ok)' : 'url(#m53-queijo)'}
                className="m53__fatia"
                data-destaque={destaque === b.id ? 'sim' : 'nao'}
              />
              {ok && <path d="M-16 0L-5 12L17 -13" className="m53__certo" />}
            </g>
            <text x={x(i)} y="228" textAnchor="middle" className="m53__rotulo">
              {i + 1}
            </text>
            {alcanca && (
              <path
                className="m53__raio"
                d={`M${x(i)} ${CY}H${i === BARREIRAS.length - 1 ? 700 : x(i + 1) - (para === i + 1 ? 26 : 0)}`}
              />
            )}
          </g>
        );
      })}
      {/* The patient. */}
      <g className="m53__pessoa" data-atingida={passa ? 'sim' : 'nao'}>
        <circle cx="724" cy={CY - 22} r="11" />
        <path
          d={`M704 ${CY + 34}V${CY + 8}Q704 ${CY - 7} 719 ${CY - 7}H729Q744 ${CY - 7} 744 ${CY + 8}V${CY + 34}Z`}
        />
      </g>
    </svg>
  );
}
