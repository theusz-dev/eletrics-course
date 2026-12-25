/*
 * Lesson 35.1: zoom from the wafer down to the atoms. Each step shows the
 * typical size, something of the same size and what it would measure if the
 * transistor were blown up to a grain of rice.
 */
import { useId, useState } from 'react';
import { formatNumber, formatSI } from '../m00/formato';
import { LEVELS, atomsAcross, blownUp, timesSmallerThanHair } from './escala';
import { Numero } from './ui';
import '../m00/widget.css';
import './m35.css';

const W = 480;
const H = 90;
const MIN = Math.log10(1e-10);
const MAX = Math.log10(1);
const x = (size: number) => 20 + ((Math.log10(size) - MIN) / (MAX - MIN)) * (W - 40);

export default function EscalaDoChip() {
  const titleId = useId();
  const [i, setI] = useState(1);
  const level = LEVELS[i]!;
  const hair = timesSmallerThanHair(level.size);
  const big = blownUp(level.size);

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Escala</p>
        <h3 className="lw__title" id={titleId}>
          Do wafer ao átomo
        </h3>
        <p className="lw__lead">
          Desça um degrau de cada vez. A régua é logarítmica: cada risco é dez vezes menor que o
          anterior.
        </p>
      </div>
      <div className="lw__body">
        <label className="lw__group">
          <span className="lw__legend">Zoom</span>
          <input
            type="range"
            min={0}
            max={LEVELS.length - 1}
            step={1}
            value={i}
            aria-valuetext={level.label}
            onChange={(e) => setI(Number(e.target.value))}
          />
          <output data-nivel>{level.label}</output>
        </label>
        <svg
          className="m35__tela"
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={`Régua de tamanhos de 0,1 nm a 1 m, marcando ${level.label}: ${formatSI(level.size, 'm')}.`}
        >
          <line x1={20} x2={W - 20} y1={50} y2={50} className="m35__grade" />
          {Array.from({ length: 11 }, (_, k) => {
            const xx = 20 + (k / 10) * (W - 40);
            return (
              <g key={k}>
                <line x1={xx} x2={xx} y1={45} y2={55} className="m35__grade" />
                {k % 3 === 1 && (
                  <text x={xx} y={72} textAnchor="middle">
                    {formatSI(10 ** (MIN + k), 'm', 1)}
                  </text>
                )}
              </g>
            );
          })}
          {LEVELS.map((l, k) => (
            <circle
              key={l.id}
              cx={x(l.size)}
              cy={50}
              r={k === i ? 7 : 3}
              fill={k === i ? '#48d17a' : '#5d676e'}
            />
          ))}
          <line x1={x(70e-6)} x2={x(70e-6)} y1={30} y2={60} className="m35__marca" />
          <text x={x(70e-6)} y={24} textAnchor="middle">
            fio de cabelo
          </text>
        </svg>
        <div className="m35__card">
          <p>
            <strong>{level.label}.</strong> {level.text}
          </p>
          <p>Mesmo tamanho de: {level.compare}.</p>
        </div>
        <div className="m35__numeros">
          <Numero label="Tamanho típico" data="tamanho">
            {formatSI(level.size, 'm', 2)}
          </Numero>
          <Numero label={hair >= 1 ? 'Vezes menor que um cabelo' : 'Vezes maior que um cabelo'}>
            {formatNumber(hair >= 1 ? hair : 1 / hair, 0)}
          </Numero>
          <Numero label="Átomos de silício enfileirados">
            {atomsAcross(level.size) >= 1e6
              ? `${formatNumber(atomsAcross(level.size) / 1e6, 0)} milhões`
              : formatNumber(atomsAcross(level.size), 0)}
          </Numero>
          <Numero label="Se o transistor fosse um grão de arroz">{formatSI(big, 'm', 2)}</Numero>
        </div>
      </div>
    </section>
  );
}
