/*
 * Lesson 34.8: a capacitive grid of 12 columns and 8 rows. Touch the grid
 * with one or two fingers (buttons, or a click on a crossing) and switch
 * between self capacitance (each electrode on its own) and mutual
 * capacitance (each crossing). Self capacitance reports ghosts.
 */
import { useId, useState } from 'react';
import { COLS, locate, measurements, ROWS, type Cell, type Scan } from './toque';
import '../m00/widget.css';
import './m34.css';

const S = 22;
const X0 = 30;
const Y0 = 24;

const PRESETS: { label: string; fingers: Cell[] }[] = [
  { label: 'Um dedo', fingers: [[3, 2]] },
  {
    label: 'Dois dedos na diagonal',
    fingers: [
      [3, 2],
      [8, 5],
    ],
  },
  {
    label: 'Dois dedos na mesma linha',
    fingers: [
      [2, 4],
      [9, 4],
    ],
  },
];

export default function GradeDeToque() {
  const titleId = useId();
  const [fingers, setFingers] = useState<Cell[]>(PRESETS[1]!.fingers);
  const [scan, setScan] = useState<Scan>('propria');
  const result = locate(fingers, scan);
  const toggle = (c: number, r: number) => {
    const has = fingers.some((f) => f[0] === c && f[1] === r);
    if (has) setFingers(fingers.filter((f) => f[0] !== c || f[1] !== r));
    else setFingers([...fingers.slice(-1), [c, r]]);
  };
  const isFinger = (c: number, r: number) => fingers.some((f) => f[0] === c && f[1] === r);
  const W = X0 + COLS * S + 10;
  const H = Y0 + ROWS * S + 10;

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Toque capacitivo</p>
        <h3 className="lw__title" id={titleId}>
          Onde estão os dedos?
        </h3>
        <p className="lw__lead">
          Doze eletrodos em colunas e oito em linhas, transparentes, debaixo do vidro. Toque nos
          cruzamentos da grade (até dois dedos) e compare os dois jeitos de medir.
        </p>
      </div>
      <div className="lw__body">
        <fieldset className="lw__group">
          <legend className="lw__legend">Medição</legend>
          <div className="lw__choices">
            {(
              [
                ['propria', 'Capacitância própria (cada eletrodo)'],
                ['mutua', 'Capacitância mútua (cada cruzamento)'],
              ] as const
            ).map(([id, label]) => (
              <label key={id} className="lw__choice">
                <input
                  type="radio"
                  name={`${titleId}-scan`}
                  checked={scan === id}
                  onChange={() => setScan(id)}
                />
                {label}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="lw__choices">
          {PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              className="lw__btn"
              onClick={() => setFingers(p.fingers)}
            >
              {p.label}
            </button>
          ))}
        </div>
        <svg
          className="m34__tela m34__grade-toque"
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={`Grade com ${fingers.length} ${fingers.length === 1 ? 'dedo' : 'dedos'}: o controlador relata ${result.reported.length} ${result.reported.length === 1 ? 'toque' : 'toques'}, ${result.ghosts.length} deles fantasmas.`}
        >
          {Array.from({ length: COLS }, (_, c) => {
            const hit = scan === 'propria' && fingers.some((f) => f[0] === c);
            return (
              <line
                key={`c${c}`}
                x1={X0 + c * S + S / 2}
                x2={X0 + c * S + S / 2}
                y1={Y0}
                y2={Y0 + ROWS * S}
                stroke={hit ? '#ffb84a' : '#2f5d8a'}
                strokeWidth={hit ? 4 : 3}
              />
            );
          })}
          {Array.from({ length: ROWS }, (_, r) => {
            const hit = scan === 'propria' && fingers.some((f) => f[1] === r);
            return (
              <line
                key={`r${r}`}
                y1={Y0 + r * S + S / 2}
                y2={Y0 + r * S + S / 2}
                x1={X0}
                x2={X0 + COLS * S}
                stroke={hit ? '#ffb84a' : '#2f6b4a'}
                strokeWidth={hit ? 4 : 3}
                opacity={0.8}
              />
            );
          })}
          {Array.from({ length: COLS * ROWS }, (_, k) => {
            const c = k % COLS;
            const r = Math.floor(k / COLS);
            return (
              <rect
                key={k}
                x={X0 + c * S}
                y={Y0 + r * S}
                width={S}
                height={S}
                fill="transparent"
                onClick={() => toggle(c, r)}
              />
            );
          })}
          {fingers.map(([c, r]) => (
            <circle
              key={`f${c}-${r}`}
              cx={X0 + c * S + S / 2}
              cy={Y0 + r * S + S / 2}
              r={9}
              fill="#e8b89a"
              opacity={0.85}
              pointerEvents="none"
            />
          ))}
          {result.reported.map(([c, r]) => (
            <circle
              key={`p${c}-${r}`}
              cx={X0 + c * S + S / 2}
              cy={Y0 + r * S + S / 2}
              r={12}
              fill="none"
              stroke={isFinger(c, r) ? '#48d17a' : '#ff6a4a'}
              strokeWidth={2.5}
              strokeDasharray={isFinger(c, r) ? undefined : '4 3'}
              pointerEvents="none"
            />
          ))}
          <text x={X0} y={16}>
            colunas (X)
          </text>
          <text x={4} y={Y0 + 12}>
            Y
          </text>
        </svg>
        <div className="m34__numeros">
          <p className="m34__numero">
            <span>Medidas por varredura</span>
            <strong>{measurements(scan)}</strong>
          </p>
          <p className="m34__numero">
            <span>Toques relatados</span>
            <strong data-relatados>{result.reported.length}</strong>
          </p>
          <p className="m34__numero">
            <span>Fantasmas</span>
            <strong data-fantasmas>{result.ghosts.length}</strong>
          </p>
        </div>
        <div role="status">
          {result.ghosts.length > 0 ? (
            <p className="lw__status lw__status--warn">
              Duas colunas e duas linhas acusaram o dedo, mas a medida não diz qual coluna combina
              com qual linha: aparecem {result.ghosts.length} pontos fantasmas (tracejados).
            </p>
          ) : (
            <p className="lw__status lw__status--ok">
              {scan === 'mutua'
                ? 'Cada cruzamento medido sozinho: os dedos aparecem exatamente onde estão.'
                : 'Sem ambiguidade com estes dedos.'}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
