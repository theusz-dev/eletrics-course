/*
 * Lesson 33.2: a small hydro plant. Choose the head, the flow and the
 * penstock; see the head lost to friction, the net head and the electric
 * power. P = ρ·g·Q·H·η, with Darcy–Weisbach for the pipe.
 */
import { useId, useState } from 'react';
import { formatNumber, formatSI } from '../m00/formato';
import { hydroPlant } from './usinas';
import '../m00/widget.css';
import './m33.css';

const W = 480;
const H = 220;

export default function UsinaHidreletrica() {
  const titleId = useId();
  const [head, setHead] = useState(60);
  const [flow, setFlow] = useState(20);
  const [diameter, setDiameter] = useState(2.5);
  const [length, setLength] = useState(300);

  const r = hydroPlant({ head, flow, diameter, length });
  const lossShare = r.loss / head;
  const fast = r.velocity > 6;
  const lossy = lossShare > 0.1;

  // Drawing: reservoir on the left, penstock down to the turbine on the right.
  const top = 40;
  const bottom = H - 40;
  const drop = bottom - top;
  const lossPx = Math.min(lossShare, 1) * drop;
  const pipeW = 4 + diameter * 3;

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Pequena central hidrelétrica</p>
        <h3 className="lw__title" id={titleId}>
          Da queda e da vazão à potência
        </h3>
        <p className="lw__lead">
          Mude a queda, a vazão e o conduto forçado. A barra da direita mostra quanto da queda sobra
          para a turbina depois do atrito no tubo.
        </p>
      </div>
      <div className="lw__body">
        <div className="lw__controls lw__controls--cols">
          <label className="lw__group">
            <span className="lw__legend">Queda bruta</span>
            <input
              type="range"
              min={5}
              max={300}
              step={1}
              value={head}
              onChange={(e) => setHead(Number(e.target.value))}
            />
            <output>{formatNumber(head, 0)} m</output>
          </label>
          <label className="lw__group">
            <span className="lw__legend">Vazão</span>
            <input
              type="range"
              min={0.5}
              max={50}
              step={0.5}
              value={flow}
              onChange={(e) => setFlow(Number(e.target.value))}
            />
            <output>{formatNumber(flow, 1)} m³/s</output>
          </label>
          <label className="lw__group">
            <span className="lw__legend">Diâmetro do conduto</span>
            <input
              type="range"
              min={0.5}
              max={4}
              step={0.1}
              value={diameter}
              onChange={(e) => setDiameter(Number(e.target.value))}
            />
            <output>{formatNumber(diameter, 1)} m</output>
          </label>
          <label className="lw__group">
            <span className="lw__legend">Comprimento do conduto</span>
            <input
              type="range"
              min={50}
              max={2000}
              step={10}
              value={length}
              onChange={(e) => setLength(Number(e.target.value))}
            />
            <output>{formatNumber(length, 0)} m</output>
          </label>
        </div>
        <svg
          className="m33__tela"
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={`Queda bruta de ${formatNumber(head, 0)} m; o atrito no conduto come ${formatNumber(r.loss, 1)} m e sobram ${formatNumber(r.netHead, 1)} m para a turbina.`}
        >
          <rect className="m33__agua" x={10} y={top} width={90} height={drop + 10} />
          <text x={14} y={top - 6}>
            reservatório
          </text>
          <line
            x1={100}
            y1={top + 30}
            x2={330}
            y2={bottom}
            stroke="#9aa5ad"
            strokeWidth={pipeW}
            strokeLinecap="round"
          />
          <text
            x={190}
            y={(top + bottom) / 2 - 8}
            transform={`rotate(32 190 ${(top + bottom) / 2})`}
          >
            conduto forçado
          </text>
          <circle cx={340} cy={bottom} r={14} fill="#48d17a" />
          <text x={340} y={bottom + 28} textAnchor="middle">
            turbina
          </text>
          {/* Head bar: net (green) and lost (red). */}
          <rect x={410} y={top} width={36} height={lossPx} fill="#ff6a4a" />
          <rect x={410} y={top + lossPx} width={36} height={drop - lossPx} fill="#48d17a" />
          <line x1={10} x2={460} y1={top} y2={top} className="m33__marca" />
          <line x1={10} x2={460} y1={bottom} y2={bottom} className="m33__grade" />
          <text x={404} y={top + Math.max(lossPx / 2, 6) + 4} textAnchor="end">
            perda {formatNumber(r.loss, 1)} m
          </text>
          <text x={404} y={top + lossPx + (drop - lossPx) / 2 + 4} textAnchor="end">
            líquida {formatNumber(r.netHead, 1)} m
          </text>
        </svg>
        <div className="m33__numeros">
          <p className="m33__numero">
            <span>Velocidade da água no tubo</span>
            <strong data-velocidade>{formatNumber(r.velocity, 1)} m/s</strong>
          </p>
          <p className="m33__numero">
            <span>Perda no conduto</span>
            <strong data-perda>{formatNumber(lossShare * 100, 1)} %</strong>
          </p>
          <p className="m33__numero">
            <span>Potência elétrica</span>
            <strong data-potencia>{formatSI(r.power, 'W')}</strong>
          </p>
          <p className="m33__numero">
            <span>Rendimento total</span>
            <strong data-rendimento>{formatNumber(r.efficiency * 100, 0)} %</strong>
          </p>
        </div>
        <div role="status">
          {lossy ? (
            <p className="lw__status lw__status--danger">
              <strong>Tubo estreito demais.</strong> O atrito come{' '}
              {formatNumber(lossShare * 100, 0)} % da queda. A perda cresce com o quadrado da
              velocidade: um tubo um pouco mais largo devolve boa parte dela.
            </p>
          ) : fast ? (
            <p className="lw__status lw__status--warn">
              <strong>Água rápida.</strong> A {formatNumber(r.velocity, 1)} m/s, um fechamento
              brusco da válvula dá um golpe de aríete forte. Condutos costumam trabalhar abaixo de
              uns 5 m/s.
            </p>
          ) : (
            <p className="lw__status lw__status--ok">
              Conduto bem dimensionado: a perda fica em {formatNumber(lossShare * 100, 1)} % da
              queda.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
