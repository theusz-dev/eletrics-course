/*
 * Lesson 31.8: three satellites, three measured distances and a receiver
 * whose clock is wrong. Each circle is a distance; with the wrong clock they
 * do not meet. Guess the clock error until they do: that is what a GPS
 * receiver solves, with one satellite more for the third dimension.
 */
import { useId, useState } from 'react';
import { formatNumber } from '../m00/formato';
import { RECEIVER, SATELLITES, fix, solveClock } from './gnss';
import '../m00/widget.css';
import './m31.css';

const W = 360;
const H = 240;
const S = 2; // px per km
const CX = W / 2;
const CY = H / 2;
const COLORS = ['m31__curva', 'm31__curva m31__curva--b', 'm31__curva m31__curva--c'];

const px = (p: [number, number]) => ({
  x: CX + (p[0] - RECEIVER[0]) * S,
  y: CY - (p[1] - RECEIVER[1]) * S,
});

export default function Trilateracao() {
  const titleId = useId();
  const [guess, setGuess] = useState(0);
  const f = fix(guess);
  const met = f.spreadKm < 0.5;
  const est = px(f.estimate);

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Posição pelos satélites</p>
        <h3 className="lw__title" id={titleId}>
          Acerte o relógio e ache o ponto
        </h3>
        <p className="lw__lead">
          Um corte plano da Terra, com três satélites a 20.200 km. O relógio do receptor está
          adiantado, e cada distância medida sai longa pelo mesmo tanto. Vista de 180 km de largura
          em volta do receptor.
        </p>
      </div>
      <div className="lw__body">
        <label className="lw__group">
          <span className="lw__legend">Erro do relógio que o receptor desconta</span>
          <input
            type="range"
            min={0}
            max={200}
            step={0.5}
            value={guess}
            onChange={(e) => setGuess(Number(e.target.value))}
          />
          <output>{formatNumber(guess, 1)} µs</output>
        </label>
        <div>
          <button
            type="button"
            className="lw__btn"
            onClick={() => setGuess(Math.round(solveClock() * 10) / 10)}
          >
            Resolver como o receptor
          </button>
        </div>
        <svg
          className="m31__tela"
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={`Três arcos de distância perto do receptor. Com ${formatNumber(guess, 1)} µs descontados, os cruzamentos ficam a até ${formatNumber(f.spreadKm, 1)} km um do outro.`}
        >
          {SATELLITES.map((s, i) => {
            const c = px(s);
            return <circle key={i} className={COLORS[i]} cx={c.x} cy={c.y} r={f.ranges[i]! * S} />;
          })}
          {f.corners.map((p, i) => {
            const c = px(p);
            return <circle key={i} className="m31__ponto" cx={c.x} cy={c.y} r={3} />;
          })}
          <circle className="m31__sat" cx={est.x} cy={est.y} r={4} />
          <line className="m31__ideal" x1={CX - 6} x2={CX + 6} y1={CY} y2={CY} />
          <line className="m31__ideal" x1={CX} x2={CX} y1={CY - 6} y2={CY + 6} />
          <text x={6} y={14}>
            cruz branca: posição verdadeira; laranja: posição calculada
          </text>
        </svg>
        <div className="m31__numeros">
          <p className="m31__numero">
            <span>Distância entre cruzamentos</span>
            <strong data-espalhamento>{formatNumber(f.spreadKm, 1)} km</strong>
          </p>
          <p className="m31__numero">
            <span>Erro da posição</span>
            <strong data-erro>{formatNumber(f.errorKm, 1)} km</strong>
          </p>
          <p className="m31__numero">
            <span>Cada µs vale</span>
            <strong>300 m</strong>
          </p>
        </div>
        <div role="status" data-fixo={met ? 'sim' : 'nao'}>
          {met ? (
            <p className="lw__status lw__status--ok">
              <strong>Os três arcos se encontram.</strong> O relógio do receptor estava adiantado{' '}
              {formatNumber(guess, 1)} µs, e agora a posição e a hora certas saem juntas.
            </p>
          ) : (
            <p className="lw__status lw__status--warn">
              Os arcos formam um triângulo de {formatNumber(f.spreadKm, 1)} km: o relógio ainda está
              errado. Mude o desconto até o triângulo virar um ponto.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
