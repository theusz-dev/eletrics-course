/*
 * Lesson 20.2: build a string of 330 W panels (in series, and strings in
 * parallel), shade some, change sun and heat, and see the curve and whether it
 * fits the inverter. The curves come from strings.ts (the same cell model as
 * the simulator).
 */
import { useId, useMemo, useState } from 'react';
import { NBSP, formatNumber } from '../m00/formato';
import { INVERTER, arrayCurve, checkInverter } from './strings';
import '../m00/widget.css';
import './solar.css';

const X0 = 52;
const X1 = 428;
const Y0 = 232;
const Y1 = 14;

const fmt = (value: number, unit: string, decimals = 0) =>
  `${formatNumber(value, decimals)}${NBSP}${unit}`;

/** A round number above `x`, for the axis. */
const ceilTo = (x: number, step: number) => Math.max(step, Math.ceil(x / step) * step);

export default function StringBuilder() {
  const id = useId();
  const [series, setSeries] = useState(8);
  const [parallel, setParallel] = useState(1);
  const [temperature, setTemperature] = useState(25);
  const [irradiance, setIrradiance] = useState(1000);
  const [shadedRaw, setShaded] = useState(0);
  const [bypass, setBypass] = useState(true);
  const shaded = Math.min(shadedRaw, series);
  const config = { series, parallel, temperature, irradiance, shaded, bypass };

  const key = JSON.stringify(config);
  // `key` stands for the fields of `config`.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const curve = useMemo(() => arrayCurve(config), [key]);
  const verdict = useMemo(
    () => checkInverter({ series, parallel, temperature: 25, irradiance: 1000, shaded: 0, bypass }),
    [series, parallel, bypass],
  );

  const vMax = ceilTo(curve.voc * 1.05, 100);
  const pMax = ceilTo(curve.mpp.p * 1.15, 1000);
  const px = (v: number) => X0 + (v / vMax) * (X1 - X0);
  const py = (p: number) => Y0 - (p / pMax) * (Y0 - Y1);
  const path = `M${curve.points.map((q) => `${px(q.v).toFixed(1)} ${py(q.p).toFixed(1)}`).join('L')}`;
  const summary = `Curva de potência de ${parallel > 1 ? `${parallel} strings de ` : 'uma string de '}${series} painéis. Máxima potência de ${fmt(curve.mpp.p, 'W')} em ${fmt(curve.mpp.v, 'V')} e ${fmt(curve.mpp.i, 'A', 1)}. Tensão em aberto ${fmt(curve.voc, 'V')}.`;

  return (
    <section className="lw solar" aria-labelledby={`${id}-titulo`}>
      <header className="lw__head">
        <p className="lw__kicker">Explore</p>
        <h3 id={`${id}-titulo`} className="lw__title">
          Monte a string
        </h3>
        <p className="lw__lead">
          Painéis de 330 W ligados a um inversor de exemplo: até {fmt(INVERTER.maxVoltage, 'V')},
          MPPT de {INVERTER.mpptMin} a {fmt(INVERTER.mpptMax, 'V')}, {fmt(INVERTER.maxCurrent, 'A')}{' '}
          por entrada.
        </p>
      </header>

      <div className="lw__body">
        <div className="lw__controls lw__controls--cols">
          <label className="lw__range">
            <span className="lw__range-head">
              <span>Painéis em série</span>
              <strong className="num">{series}</strong>
            </span>
            <input
              type="range"
              min={1}
              max={18}
              value={series}
              onChange={(e) => setSeries(Number(e.target.value))}
            />
          </label>
          <label className="lw__field">
            Strings em paralelo
            <select value={parallel} onChange={(e) => setParallel(Number(e.target.value))}>
              {[1, 2, 3].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <label className="lw__range">
            <span className="lw__range-head">
              <span>Painéis com sombra embaixo</span>
              <strong className="num">{shaded}</strong>
            </span>
            <input
              type="range"
              min={0}
              max={Math.min(series, 6)}
              value={shaded}
              onChange={(e) => setShaded(Number(e.target.value))}
            />
          </label>
          <label className="lw__range">
            <span className="lw__range-head">
              <span>Sol</span>
              <strong className="num">{fmt(irradiance, 'W/m²')}</strong>
            </span>
            <input
              type="range"
              min={200}
              max={1000}
              step={100}
              value={irradiance}
              onChange={(e) => setIrradiance(Number(e.target.value))}
            />
          </label>
          <label className="lw__range">
            <span className="lw__range-head">
              <span>Temperatura das células</span>
              <strong className="num">{fmt(temperature, '°C')}</strong>
            </span>
            <input
              type="range"
              min={10}
              max={70}
              step={5}
              value={temperature}
              onChange={(e) => setTemperature(Number(e.target.value))}
            />
          </label>
          <label className="lw__check">
            <input type="checkbox" checked={bypass} onChange={(e) => setBypass(e.target.checked)} />
            Diodos de bypass
          </label>
        </div>

        <svg className="solar__plot" viewBox="0 0 440 280" role="img" aria-label={summary}>
          {[0, 1, 2, 3, 4].map((k) => (
            <g key={k}>
              <line
                x1={px((vMax * k) / 4)}
                x2={px((vMax * k) / 4)}
                y1={Y1}
                y2={Y0}
                className="solar__grid"
              />
              <text x={px((vMax * k) / 4)} y={Y0 + 18} textAnchor="middle" className="solar__tick">
                {formatNumber((vMax * k) / 4, 0)}
              </text>
              <line
                x1={X0}
                x2={X1}
                y1={py((pMax * k) / 4)}
                y2={py((pMax * k) / 4)}
                className="solar__grid"
              />
              <text x={X0 - 6} y={py((pMax * k) / 4) + 4} textAnchor="end" className="solar__tick">
                {formatNumber((pMax * k) / 4, 0)}
              </text>
            </g>
          ))}
          {px(INVERTER.maxVoltage) < X1 && (
            <line
              x1={px(INVERTER.maxVoltage)}
              x2={px(INVERTER.maxVoltage)}
              y1={Y1}
              y2={Y0}
              className="solar__limit"
            />
          )}
          <path d={path} className="solar__curve" />
          <circle cx={px(curve.mpp.v)} cy={py(curve.mpp.p)} r="6" className="solar__dot" />
          <text x={(X0 + X1) / 2} y={272} textAnchor="middle" className="solar__axis">
            Tensão (V)
          </text>
          <text
            x={14}
            y={(Y0 + Y1) / 2}
            textAnchor="middle"
            transform={`rotate(-90 14 ${(Y0 + Y1) / 2})`}
            className="solar__axis"
          >
            Potência (W)
          </text>
        </svg>

        <div className="lw__output" aria-live="polite">
          <div className="solar__values">
            <div>
              <p className="lw__value-label">Máxima potência</p>
              <p className="lw__value solar__value">{fmt(curve.mpp.p, 'W')}</p>
            </div>
            <div>
              <p className="lw__value-label">No ponto</p>
              <p className="lw__value solar__value">
                {fmt(curve.mpp.v, 'V')} · {fmt(curve.mpp.i, 'A', 1)}
              </p>
            </div>
            <div>
              <p className="lw__value-label">Em aberto</p>
              <p className="lw__value solar__value">{fmt(curve.voc, 'V')}</p>
            </div>
          </div>
          <div className={`lw__status lw__status--${verdict.tone}`}>
            <span className="lw__status-dot" aria-hidden="true" />
            <div>
              <p>
                <strong>{verdict.label}</strong>
              </p>
              <p className="lw__note">{verdict.note}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
