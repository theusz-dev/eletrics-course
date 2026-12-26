/*
 * Lesson 36.4: one phase against three. The power of a single phase pulses
 * twice per cycle between zero and twice the average; three balanced phases
 * add to a constant. And the metal each system needs for the same power and
 * the same loss.
 */
import { useId, useState } from 'react';
import { formatNumber } from '../m00/formato';
import { instantPower, metalRelative, SYSTEMS } from './linha';
import '../m00/widget.css';
import './m36.css';

const W = 640;
const H = 170;
const T = 2 / 60;
const N = 240;
const px = (t: number) => 40 + (t / T) * (W - 60);
const py = (p: number) => 20 + ((2.1 - p) / 2.1) * (H - 50);
const COLORS = ['#ff6a4a', '#ffb84a', '#8ab4ff'];

export default function TresFases() {
  const titleId = useId();
  const [phases, setPhases] = useState<1 | 3>(1);
  const pts = (fn: (t: number) => number) =>
    Array.from({ length: N + 1 }, (_, k) => {
      const t = (k / N) * T;
      return `${k ? 'L' : 'M'}${px(t)},${py(fn(t))}`;
    }).join(' ');
  // Power of each phase alone (as a share of the total average).
  const phase = (k: number) => (t: number) =>
    (2 * Math.sin(2 * Math.PI * 60 * t - (2 * Math.PI * k) / 3) ** 2) / phases;

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Por que três fases</p>
        <h3 className="lw__title" id={titleId}>
          Uma fase pulsa, três fases somam constante
        </h3>
        <p className="lw__lead">
          A carga consome a mesma potência média nos dois casos. Compare a potência instante a
          instante, em dois ciclos de 60 Hz.
        </p>
      </div>
      <div className="lw__body">
        <fieldset className="lw__group">
          <legend className="lw__legend">Sistema</legend>
          <div className="lw__choices">
            {([1, 3] as const).map((n) => (
              <label key={n} className="lw__choice">
                <input
                  type="radio"
                  name={`${titleId}-fases`}
                  checked={phases === n}
                  onChange={() => setPhases(n)}
                />
                {n === 1 ? 'Monofásico' : 'Trifásico equilibrado'}
              </label>
            ))}
          </div>
        </fieldset>
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="m36__tela"
          role="img"
          aria-label={
            phases === 1
              ? 'Potência monofásica: vai de zero ao dobro da média, 120 vezes por segundo.'
              : 'Potência trifásica: cada fase pulsa, mas a soma das três fica constante, igual à média.'
          }
        >
          {[0, 1, 2].map((p) => (
            <g key={p}>
              <line x1={px(0)} x2={px(T)} y1={py(p)} y2={py(p)} className="m36__grade" />
              <text x={px(0) - 6} y={py(p) + 4} textAnchor="end">
                {p === 1 ? 'média' : `${p}×`}
              </text>
            </g>
          ))}
          {phases === 3 &&
            [0, 1, 2].map((k) => (
              <path
                key={k}
                d={pts(phase(k))}
                fill="none"
                stroke={COLORS[k]}
                strokeWidth={1.2}
                opacity={0.8}
              />
            ))}
          <path d={pts((t) => instantPower(t, phases))} className="m36__curva" />
          <text x={W - 20} y={H - 10} textAnchor="end">
            2 ciclos (33 ms)
          </text>
        </svg>
        <p className="m36__card" role="status" data-fases={phases}>
          {phases === 1
            ? 'Uma fase entrega a energia em pulsos, 120 por segundo. Um gerador grande sentiria isso como um tranco no eixo, e um motor monofásico vibra por isso.'
            : 'Cada fase continua pulsando (linhas finas), mas os pulsos se encaixam e a soma (linha verde) é constante: o gerador gira sem trancos e os motores trifásicos giram lisos.'}
        </p>
        <div className="lw__group">
          <span className="lw__legend">
            Metal de cabo para a mesma potência, a mesma perda e a mesma tensão entre fios
          </span>
          <ol className="m36__passos">
            {SYSTEMS.map((sys) => (
              <li key={sys.id}>
                <span>{sys.label}</span>
                <span data-metal={sys.id}>{formatNumber(metalRelative(sys.id) * 100, 0)} %</span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
