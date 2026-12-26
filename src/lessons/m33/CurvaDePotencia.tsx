/*
 * Lesson 33.7: the power curve of a wind turbine and the winds of a site.
 * Change the rotor and the generator, the mean wind and how steady it is
 * (Weibull shape); see the curve, how often each wind blows, the energy of a
 * year and the capacity factor.
 */
import { useId, useMemo, useState } from 'react';
import { formatNumber } from '../m00/formato';
import { annualWindEnergy, ratedSpeed, turbinePower, weibull, type WindTurbine } from './vento';
import '../m00/widget.css';
import './m33.css';

const W = 480;
const H = 220;
const X0 = 40;
const Y0 = 16;
const PW = W - X0 - 14;
const PH = H - Y0 - 30;
const VMAX = 28;

const SITES = [
  { id: 'sul', label: 'Ventos variáveis (k = 2)', k: 2 },
  { id: 'nordeste', label: 'Ventos constantes, como os alísios do Nordeste (k = 3)', k: 3 },
];

export default function CurvaDePotencia() {
  const titleId = useId();
  const [diameter, setDiameter] = useState(150);
  const [ratedMw, setRatedMw] = useState(5);
  const [mean, setMean] = useState(8);
  const [k, setK] = useState(3);

  const turbine: WindTurbine = { diameter, rated: ratedMw * 1e6, cutIn: 3, cutOut: 25 };
  const vr = ratedSpeed(turbine);
  const year = useMemo(
    () => annualWindEnergy({ diameter, rated: ratedMw * 1e6, cutIn: 3, cutOut: 25 }, mean, k),
    [diameter, ratedMw, mean, k],
  );

  const x = (v: number) => X0 + (v / VMAX) * PW;
  const y = (p: number) => Y0 + PH - (p / (ratedMw * 1e6 * 1.1)) * PH;
  const curve: string[] = [];
  for (let v = 0; v <= VMAX; v += 0.1)
    curve.push(`${x(v).toFixed(1)},${y(turbinePower(turbine, v)).toFixed(1)}`);
  const peak = weibull(Math.max(mean * 0.9, 1), mean, k) * 1.3;
  const bars: { v: number; f: number }[] = [];
  for (let v = 0.5; v < VMAX; v += 1) bars.push({ v, f: weibull(v, mean, k) });

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Aerogerador</p>
        <h3 className="lw__title" id={titleId}>
          A curva de potência e o vento do lugar
        </h3>
        <p className="lw__lead">
          A curva verde é a potência do aerogerador em cada velocidade do vento. As barras azuis
          mostram quanto tempo do ano o vento passa em cada velocidade.
        </p>
      </div>
      <div className="lw__body">
        <div className="lw__controls lw__controls--cols">
          <label className="lw__group">
            <span className="lw__legend">Diâmetro do rotor</span>
            <input
              type="range"
              min={60}
              max={180}
              step={5}
              value={diameter}
              onChange={(e) => setDiameter(Number(e.target.value))}
            />
            <output>{formatNumber(diameter, 0)} m</output>
          </label>
          <label className="lw__group">
            <span className="lw__legend">Potência do gerador</span>
            <input
              type="range"
              min={1.5}
              max={7}
              step={0.1}
              value={ratedMw}
              onChange={(e) => setRatedMw(Number(e.target.value))}
            />
            <output>{formatNumber(ratedMw, 1)} MW</output>
          </label>
          <label className="lw__group">
            <span className="lw__legend">Vento médio na altura do cubo</span>
            <input
              type="range"
              min={4}
              max={10}
              step={0.1}
              value={mean}
              onChange={(e) => setMean(Number(e.target.value))}
            />
            <output>{formatNumber(mean, 1)} m/s</output>
          </label>
        </div>
        <fieldset className="lw__group">
          <legend className="lw__legend">Regime de ventos</legend>
          <div className="lw__choices">
            {SITES.map((s) => (
              <label key={s.id} className="lw__choice">
                <input
                  type="radio"
                  name={`${titleId}-k`}
                  checked={k === s.k}
                  onChange={() => setK(s.k)}
                />
                {s.label}
              </label>
            ))}
          </div>
        </fieldset>
        <svg
          className="m33__tela"
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={`Curva de potência: começa a gerar em 3 m/s, chega a ${formatNumber(ratedMw, 1)} MW em ${formatNumber(vr, 1)} m/s e para acima de 25 m/s.`}
        >
          {bars.map((b) => {
            const h = Math.min(b.f / peak, 1) * PH * 0.9;
            return (
              <rect
                key={b.v}
                className="m33__barra m33__barra--b"
                opacity={0.45}
                x={x(b.v - 0.45)}
                y={Y0 + PH - h}
                width={x(0.9) - x(0)}
                height={h}
              />
            );
          })}
          <line x1={X0} x2={W - 10} y1={Y0 + PH} y2={Y0 + PH} className="m33__grade" />
          <line
            x1={X0}
            x2={W - 10}
            y1={y(ratedMw * 1e6)}
            y2={y(ratedMw * 1e6)}
            className="m33__grade"
          />
          <text x={X0 - 4} y={y(ratedMw * 1e6) + 4} textAnchor="end">
            {formatNumber(ratedMw, 1)}
          </text>
          <polyline className="m33__curva" points={curve.join(' ')} />
          {[0, 5, 10, 15, 20, 25].map((v) => (
            <text key={v} x={x(v)} y={H - 12} textAnchor="middle">
              {v}
            </text>
          ))}
          <text x={W - 10} y={H - 1} textAnchor="end">
            vento (m/s)
          </text>
          <text x={4} y={12}>
            MW
          </text>
        </svg>
        <div className="m33__numeros">
          <p className="m33__numero">
            <span>Velocidade nominal</span>
            <strong data-nominal>{formatNumber(vr, 1)} m/s</strong>
          </p>
          <p className="m33__numero">
            <span>Energia no ano</span>
            <strong data-energia>{formatNumber(year.energy / 1000, 1)} GWh</strong>
          </p>
          <p className="m33__numero">
            <span>Fator de capacidade</span>
            <strong data-fator>{formatNumber(year.capacityFactor * 100, 0)} %</strong>
          </p>
        </div>
      </div>
    </section>
  );
}
