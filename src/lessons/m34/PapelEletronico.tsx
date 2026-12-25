/*
 * Lesson 34.7: three microcapsules of electronic paper that start white,
 * grey and black. Paint them all white or all black, with the fast update
 * (one short pulse) or the full one (the flash), and compare what is left.
 */
import { useId, useState } from 'react';
import { formatNumber } from '../m00/formato';
import { update, type Update, type UpdateResult } from './epaper';
import '../m00/widget.css';
import './m34.css';

const START = [1, 0.5, 0];
const NAMES = ['Era branco', 'Era cinza', 'Era preto'];
/** Positions of the particles inside a capsule, the same on every page. */
const DOTS = Array.from({ length: 22 }, (_, i) => {
  const a = i * 2.39996;
  const r = 0.45 + (0.4 * ((i * 37) % 11)) / 11;
  return [Math.cos(a) * r, Math.sin(a) * r * 0.45] as const;
});

function Capsule({ white, x }: { white: number; x: number }) {
  // White particles sit at the top by `white`; black ones at the opposite side.
  const yw = -26 + (1 - white) * 52;
  const yb = 26 - (1 - white) * 52;
  return (
    <g transform={`translate(${x} 80)`}>
      <circle r={40} fill="#2a3a46" opacity={0.35} stroke="#8ab4ff" strokeWidth={1} />
      {DOTS.map(([dx, dy], i) => (
        <circle key={`b${i}`} cx={dx * 34} cy={yb + dy * 30} r={4} fill="#111" stroke="#333" />
      ))}
      {DOTS.map(([dx, dy], i) => (
        <circle key={`w${i}`} cx={-dx * 34} cy={yw - dy * 30} r={4} fill="#f2f2ee" />
      ))}
    </g>
  );
}

export default function PapelEletronico() {
  const titleId = useId();
  const [pixels, setPixels] = useState(START);
  const [mode, setMode] = useState<Update>('rapida');
  const [celsius, setCelsius] = useState(25);
  const [last, setLast] = useState<UpdateResult | null>(null);

  const paint = (target: 0 | 1) => {
    const r = update(pixels, target, mode, celsius);
    setPixels(r.pixels);
    setLast(r);
  };

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Papel eletrônico</p>
        <h3 className="lw__title" id={titleId}>
          Pinte as três cápsulas da mesma cor
        </h3>
        <p className="lw__lead">
          Cada cápsula tem partículas brancas com carga positiva e pretas com carga negativa. A
          tensão no eletrodo de baixo empurra umas para cima e puxa as outras para baixo. Sem
          tensão, elas ficam onde estão.
        </p>
      </div>
      <div className="lw__body">
        <div className="lw__controls lw__controls--cols">
          <fieldset className="lw__group">
            <legend className="lw__legend">Atualização</legend>
            <div className="lw__choices">
              {(
                [
                  ['rapida', 'Rápida (um pulso)'],
                  ['completa', 'Completa (pisca)'],
                ] as const
              ).map(([id, label]) => (
                <label key={id} className="lw__choice">
                  <input
                    type="radio"
                    name={`${titleId}-modo`}
                    checked={mode === id}
                    onChange={() => setMode(id)}
                  />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>
          <label className="lw__group">
            <span className="lw__legend">Temperatura</span>
            <input
              type="range"
              min={0}
              max={35}
              step={5}
              value={celsius}
              onChange={(e) => setCelsius(Number(e.target.value))}
            />
            <output>{celsius} °C</output>
          </label>
        </div>
        <div className="lw__choices">
          <button type="button" className="lw__btn lw__btn--primary" onClick={() => paint(1)}>
            Pintar de branco
          </button>
          <button type="button" className="lw__btn lw__btn--primary" onClick={() => paint(0)}>
            Pintar de preto
          </button>
          <button
            type="button"
            className="lw__btn"
            onClick={() => {
              setPixels(START);
              setLast(null);
            }}
          >
            Recomeçar
          </button>
        </div>
        <svg
          className="m34__tela"
          viewBox="0 0 300 190"
          role="img"
          aria-label={`Três cápsulas: ${pixels.map((w, i) => `${NAMES[i]!.toLowerCase()}, agora ${formatNumber(w * 100, 0)} % branco`).join('; ')}.`}
        >
          {pixels.map((w, i) => (
            <g key={i}>
              <Capsule white={w} x={55 + i * 95} />
              <rect
                x={30 + i * 95}
                y={130}
                width={50}
                height={22}
                rx={3}
                fill={`rgb(${Math.round(30 + 205 * w)} ${Math.round(30 + 205 * w)} ${Math.round(28 + 200 * w)})`}
                stroke="#555"
              />
              <text x={55 + i * 95} y={172} textAnchor="middle">
                {NAMES[i]}
              </text>
            </g>
          ))}
        </svg>
        <div className="m34__numeros">
          <p className="m34__numero">
            <span>Tempo da atualização</span>
            <strong>{last ? `${formatNumber(last.time, 2)} s` : '—'}</strong>
          </p>
          <p className="m34__numero">
            <span>Diferença entre as cápsulas</span>
            <strong data-fantasma>
              {formatNumber((Math.max(...pixels) - Math.min(...pixels)) * 100, 0)} %
            </strong>
          </p>
        </div>
        <div role="status">
          {last &&
            (last.ghost > 0.05 ? (
              <p className="lw__status lw__status--warn">
                Fantasma: o mesmo pulso não levou todas ao mesmo lugar. A que estava longe da cor
                final ficou no meio do caminho.
              </p>
            ) : (
              <p className="lw__status lw__status--ok">
                Todas iguais.{' '}
                {last.flashes
                  ? 'O preço foi a tela piscar e mais tempo de atualização.'
                  : 'Elas já começaram perto da cor final.'}
              </p>
            ))}
        </div>
      </div>
    </section>
  );
}
