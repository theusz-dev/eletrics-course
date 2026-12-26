/*
 * Lesson 33.1: the energy of a plant over a year. Choose the kind of plant
 * and its power; see the energy of each month, the year's total, the
 * capacity factor and how many homes it supplies. A second plant can be drawn
 * beside it to see how rivers and the Northeast winds complement each other.
 */
import { useId, useState } from 'react';
import { formatNumber } from '../m00/formato';
import {
  annualEnergy,
  findPlant,
  homesSupplied,
  monthlyEnergy,
  PLANTS,
  type PlantId,
} from './usinas';
import '../m00/widget.css';
import './m33.css';

const W = 480;
const H = 200;
const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

export default function EnergiaDoAno() {
  const titleId = useId();
  const [id, setId] = useState<PlantId>('hidro');
  const [other, setOther] = useState<PlantId | ''>('');
  const [mw, setMw] = useState(100);

  const plant = findPlant(id);
  const months = monthlyEnergy(mw, plant);
  const second = other ? monthlyEnergy(mw, findPlant(other)) : null;
  const year = annualEnergy(mw, plant.capacityFactor);
  const top = Math.max(...months, ...(second ?? [0])) * 1.15;
  const bw = (W - 50) / 12;

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Usina de verdade</p>
        <h3 className="lw__title" id={titleId}>
          Quanta energia uma usina entrega no ano
        </h3>
        <p className="lw__lead">
          Escolha o tipo de usina e a potência. As barras mostram a energia de cada mês, com valores
          típicos do Brasil.
        </p>
      </div>
      <div className="lw__body">
        <fieldset className="lw__group">
          <legend className="lw__legend">Usina</legend>
          <div className="lw__choices">
            {PLANTS.map((p) => (
              <label key={p.id} className="lw__choice">
                <input
                  type="radio"
                  name={`${titleId}-usina`}
                  checked={id === p.id}
                  onChange={() => setId(p.id)}
                />
                {p.label}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="lw__controls lw__controls--cols">
          <label className="lw__group">
            <span className="lw__legend">Potência instalada</span>
            <input
              type="range"
              min={10}
              max={1000}
              step={10}
              value={mw}
              onChange={(e) => setMw(Number(e.target.value))}
            />
            <output>{formatNumber(mw, 0)} MW</output>
          </label>
          <label className="lw__field">
            <span className="lw__legend">Comparar com</span>
            <select value={other} onChange={(e) => setOther(e.target.value as PlantId | '')}>
              <option value="">Nenhuma</option>
              {PLANTS.filter((p) => p.id !== id).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </label>
        </div>
        <svg
          className="m33__tela"
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={`Energia de cada mês de uma usina de ${formatNumber(mw, 0)} MW, ${plant.label.toLowerCase()}. O mês mais forte dá ${formatNumber(Math.max(...months) / 1000, 1)} GWh e o mais fraco, ${formatNumber(Math.min(...months) / 1000, 1)} GWh.`}
        >
          <line x1={36} x2={W - 8} y1={H - 24} y2={H - 24} className="m33__grade" />
          {months.map((e, i) => {
            const x = 40 + i * bw;
            const h = (e / top) * (H - 50);
            const w = second ? bw * 0.42 : bw * 0.7;
            return (
              <g key={i}>
                <rect className="m33__barra" x={x} y={H - 24 - h} width={w} height={h} />
                {second && (
                  <rect
                    className="m33__barra m33__barra--b"
                    x={x + w + 1}
                    y={H - 24 - (second[i]! / top) * (H - 50)}
                    width={w}
                    height={(second[i]! / top) * (H - 50)}
                  />
                )}
                <text x={x + bw * 0.35} y={H - 8} textAnchor="middle">
                  {MONTHS[i]}
                </text>
              </g>
            );
          })}
          <text x={4} y={14}>
            GWh por mês (verde: {plant.label.toLowerCase()}
            {other ? `; azul: ${findPlant(other).label.toLowerCase()}` : ''})
          </text>
          <text x={32} y={H - 24 - (top / 1.15 / top) * (H - 50) + 4} textAnchor="end">
            {formatNumber(top / 1.15 / 1000, 1)}
          </text>
        </svg>
        <div className="m33__numeros">
          <p className="m33__numero">
            <span>Energia no ano</span>
            <strong data-energia>{formatNumber(year / 1000, 0)} GWh</strong>
          </p>
          <p className="m33__numero">
            <span>Fator de capacidade</span>
            <strong data-fator>{formatNumber(plant.capacityFactor * 100, 0)} %</strong>
          </p>
          <p className="m33__numero">
            <span>Casas atendidas (160 kWh por mês)</span>
            <strong data-casas>
              {formatNumber(Math.round(homesSupplied(year) / 1000) * 1000, 0)}
            </strong>
          </p>
        </div>
        <p className="lw__note">
          Uma usina de {formatNumber(mw, 0)} MW funcionando o ano inteiro na potência máxima daria{' '}
          {formatNumber((mw * 8760) / 1000, 0)} GWh. O fator de capacidade é a fração disso que ela
          entrega de verdade.
        </p>
      </div>
    </section>
  );
}
