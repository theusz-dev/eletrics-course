/*
 * Lesson 33.8: what the controls of a 5 MW, 150 m wind turbine do at each
 * wind speed. Below rated, the converter sets the rotor speed for the best
 * tip speed ratio; above it, the pitch turns the blades to spill the excess;
 * above 25 m/s the blades go to feather and the rotor stops.
 */
import { useId, useState } from 'react';
import { formatNumber } from '../m00/formato';
import { operatingPoint, TYPICAL_TURBINE, turbinePower, type Region } from './vento';
import '../m00/widget.css';
import './m33.css';

const W = 480;
const H = 180;
const X0 = 36;
const PW = 260;
const PH = H - 46;
const VMAX = 30;

const REGIONS: Record<Region, { title: string; text: string }> = {
  parada: {
    title: 'Parado, esperando vento',
    text: 'Abaixo de 3 m/s o vento não paga as perdas. O rotor fica girando devagar, solto, ou parado.',
  },
  otimo: {
    title: 'Caçando o melhor λ',
    text: 'O conversor ajusta a rotação para manter a ponta da pá cerca de 8 vezes mais rápida que o vento, onde o rotor tira o máximo da energia. As pás ficam no ângulo de trabalho (0°).',
  },
  'rotacao-maxima': {
    title: 'Rotação no limite',
    text: 'A ponta da pá chegou a 75 m/s, o limite por ruído e desgaste. A rotação para de subir, λ cai um pouco e a potência continua crescendo até a nominal.',
  },
  passo: {
    title: 'Controle de passo',
    text: 'Vento acima do nominal: os motores do cubo giram as pás para que elas peguem menos vento. A potência fica cravada na nominal e a rotação, no limite.',
  },
  bandeira: {
    title: 'Pás em bandeira, rotor parado',
    text: 'Acima de 25 m/s as pás giram até 90°, de lado para o vento, o rotor para e o freio segura. A torre e as pás não aguentariam gerar com esse vento.',
  },
};

export default function ControleDePasso() {
  const titleId = useId();
  const [v, setV] = useState(8);
  const op = operatingPoint(TYPICAL_TURBINE, v);
  const region = REGIONS[op.region];
  const rated = TYPICAL_TURBINE.rated;
  const x = (s: number) => X0 + (s / VMAX) * PW;
  const y = (p: number) => 16 + PH - (p / (rated * 1.15)) * PH;
  const curve: string[] = [];
  for (let s = 0; s <= VMAX; s += 0.1)
    curve.push(`${x(s).toFixed(1)},${y(turbinePower(TYPICAL_TURBINE, s)).toFixed(1)}`);
  // Blade section: the chord turns with the pitch angle (wind from the left).
  const bx = 400;
  const by = 86;
  const pitch = op.pitch;

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Controle do aerogerador</p>
        <h3 className="lw__title" id={titleId}>
          Do vento fraco à tempestade
        </h3>
        <p className="lw__lead">
          Um aerogerador de 5 MW e 150 m de rotor. Mude o vento e veja a rotação, o ângulo das pás e
          a potência.
        </p>
      </div>
      <div className="lw__body">
        <label className="lw__group">
          <span className="lw__legend">Velocidade do vento</span>
          <input
            type="range"
            min={0}
            max={VMAX}
            step={0.5}
            value={v}
            onChange={(e) => setV(Number(e.target.value))}
          />
          <output>{formatNumber(v, 1)} m/s</output>
        </label>
        <svg
          className="m33__tela"
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={`Com vento de ${formatNumber(v, 1)} m/s: ${region.title.toLowerCase()}. Potência de ${formatNumber(op.power / 1e6, 2)} MW, pás a ${formatNumber(pitch, 0)} graus.`}
        >
          <line x1={X0} x2={X0 + PW} y1={16 + PH} y2={16 + PH} className="m33__grade" />
          <polyline className="m33__curva" points={curve.join(' ')} />
          <circle cx={x(v)} cy={y(op.power)} r={5} fill="#ffb84a" />
          {[0, 10, 20, 30].map((s) => (
            <text key={s} x={x(s)} y={H - 14} textAnchor="middle">
              {s}
            </text>
          ))}
          <text x={X0 + PW} y={H - 2} textAnchor="end">
            vento (m/s)
          </text>
          <text x={4} y={12}>
            potência
          </text>
          <text x={bx} y={18} textAnchor="middle">
            seção da pá
          </text>
          <text x={bx - 70} y={by + 4}>
            vento →
          </text>
          <g transform={`translate(${bx} ${by}) rotate(${pitch})`}>
            <path d="M -40 0 C -30 -10, 10 -9, 40 0 C 10 4, -30 6, -40 0 Z" fill="#c9d1d6" />
          </g>
          <text x={bx} y={by + 52} textAnchor="middle">
            passo {formatNumber(pitch, 0)}°
          </text>
        </svg>
        <div className="m33__numeros">
          <p className="m33__numero">
            <span>Potência</span>
            <strong data-potencia>{formatNumber(op.power / 1e6, 2)} MW</strong>
          </p>
          <p className="m33__numero">
            <span>Rotação do rotor</span>
            <strong>{formatNumber(op.rpm, 1)} rpm</strong>
          </p>
          <p className="m33__numero">
            <span>λ (ponta ÷ vento)</span>
            <strong>{formatNumber(op.lambda, 1)}</strong>
          </p>
          <p className="m33__numero">
            <span>Ângulo de passo</span>
            <strong data-passo>{formatNumber(pitch, 0)}°</strong>
          </p>
          <p className="m33__numero">
            <span>Cp</span>
            <strong>{formatNumber(op.cp, 2)}</strong>
          </p>
        </div>
        <div role="status" data-regiao={op.region}>
          <p
            className={`lw__status ${op.region === 'bandeira' ? 'lw__status--warn' : 'lw__status--ok'}`}
          >
            <strong>{region.title}.</strong> {region.text}
          </p>
        </div>
      </div>
    </section>
  );
}
