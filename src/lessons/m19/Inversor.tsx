/*
 * Lesson 19.5: a frequency inverter in V/f feeding the 1 CV motor. The
 * student picks the output frequency, the load and the low-speed boost, and
 * reads voltage, speed, torque and current, over the torque × speed curve.
 * Physics in vf-motor.ts.
 */
import { useId, useState } from 'react';
import { formatNumber } from '../m00/formato';
import { RATED_HZ, breakdown, friction, motorAt, runningPoint, syncRpm, vfVolts } from './vf-motor';
import '../m00/widget.css';
import './inversor.css';

const MAX_RPM = 2700;
const MAX_NM = 18;
const X0 = 40;
const X1 = 336;
const Y0 = 190;
const Y1 = 12;
const px = (rpm: number) => X0 + (rpm / MAX_RPM) * (X1 - X0);
const py = (nm: number) => Y0 - (Math.min(nm, MAX_NM) / MAX_NM) * (Y0 - Y1);

function curve(hz: number, volts: number): string {
  let d = '';
  for (let k = 0; k <= 120; k++) {
    const rpm = (k / 120) * syncRpm(hz);
    d += `${k ? 'L' : 'M'}${px(rpm).toFixed(1)} ${py(motorAt(rpm, hz, volts).torque).toFixed(1)}`;
  }
  return d;
}

const RATED_CURVE = curve(RATED_HZ, vfVolts(RATED_HZ));

export default function Inversor() {
  const id = useId();
  const [hz, setHz] = useState(60);
  const [load, setLoad] = useState(2);
  const [boost, setBoost] = useState(0);

  const volts = vfVolts(hz, boost / 100);
  const peak = breakdown(hz, volts);
  const point = runningPoint(hz, load, boost / 100);
  const stalled = point === null;
  const rpm = point?.rpm ?? 0;
  // Stalled: the motor draws its locked-rotor current.
  const current = point?.current ?? motorAt(0, hz, volts).current;

  const sliders = [
    { label: 'Frequência de saída', value: hz, set: setHz, min: 5, max: 90, step: 1, unit: 'Hz' },
    { label: 'Carga no eixo', value: load, set: setLoad, min: 0, max: 10, step: 0.5, unit: 'N·m' },
    {
      label: 'Reforço de torque (boost)',
      value: boost,
      set: setBoost,
      min: 0,
      max: 15,
      step: 1,
      unit: '%',
    },
  ];

  const summary = stalled
    ? `Com ${hz} Hz e ${formatNumber(volts, 0)} V o motor não sustenta a carga de ${formatNumber(load, 1)} N·m: fica parado.`
    : `Com ${hz} Hz e ${formatNumber(volts, 0)} V o motor gira a ${formatNumber(rpm, 0)} rpm com ${formatNumber(load, 1)} N·m de carga. Torque máximo nesta frequência: ${formatNumber(peak.torque, 1)} N·m.`;

  return (
    <section className="lw inversor" aria-labelledby={`${id}-titulo`} data-widget="inversor">
      <header className="lw__head">
        <p className="lw__kicker">Explore</p>
        <h3 id={`${id}-titulo`} className="lw__title">
          Inversor em V/f: frequência, rotação e torque
        </h3>
        <p className="lw__lead">
          O motor de 1 CV (4 polos, 220 V em triângulo) alimentado por um inversor. Mude a
          frequência, a carga e o reforço de torque.
        </p>
      </header>

      <div className="lw__body inversor__body">
        <div className="lw__controls">
          {sliders.map((s) => (
            <label key={s.label} className="lw__range">
              <span className="lw__range-head">
                <span>{s.label}</span>
                <strong className="num">
                  {formatNumber(s.value, 1)} {s.unit}
                </strong>
              </span>
              <input
                type="range"
                min={s.min}
                max={s.max}
                step={s.step}
                value={s.value}
                aria-valuetext={`${formatNumber(s.value, 1)} ${s.unit}`}
                onChange={(e) => s.set(Number(e.target.value))}
              />
            </label>
          ))}

          <dl className="inversor__readings">
            <div>
              <dt className="lw__value-label">Tensão no motor</dt>
              <dd className="num" data-leitura="tensao">
                {formatNumber(volts, 0)} V
              </dd>
            </div>
            <div>
              <dt className="lw__value-label">Campo girante</dt>
              <dd className="num">{formatNumber(syncRpm(hz), 0)} rpm</dd>
            </div>
            <div>
              <dt className="lw__value-label">Rotação do eixo</dt>
              <dd className="num" data-leitura="rotacao">
                {formatNumber(rpm, 0)} rpm
              </dd>
            </div>
            <div>
              <dt className="lw__value-label">Torque máximo</dt>
              <dd className="num" data-leitura="torque">
                {formatNumber(peak.torque, 1)} N·m
              </dd>
            </div>
            <div>
              <dt className="lw__value-label">Corrente no motor</dt>
              <dd className="num">{formatNumber(current, 1)} A</dd>
            </div>
          </dl>
        </div>

        <figure className="inversor__figure">
          <svg viewBox="0 0 360 224" role="img" aria-label={`Curva de torque. ${summary}`}>
            <line x1={X0} x2={X1} y1={Y0} y2={Y0} className="inversor__axis" />
            <line x1={X0} x2={X0} y1={Y1} y2={Y0} className="inversor__axis" />
            {[0, 900, 1800, 2700].map((v) => (
              <text key={v} x={px(v)} y={Y0 + 14} className="inversor__tick">
                {formatNumber(v, 0)}
              </text>
            ))}
            {[6, 12, 18].map((v) => (
              <text key={v} x={X0 - 6} y={py(v) + 4} className="inversor__tick inversor__tick--end">
                {v}
              </text>
            ))}
            <text x={X0 + 4} y={Y1} className="inversor__tick inversor__tick--start">
              torque (N·m)
            </text>
            <text x={X1} y={Y0 + 28} className="inversor__tick inversor__tick--end">
              rotação (rpm)
            </text>
            <path d={RATED_CURVE} className="inversor__curve inversor__curve--rated" />
            <path d={curve(hz, volts)} className="inversor__curve" />
            <line
              x1={X0}
              x2={X1}
              y1={py(load + friction(rpm))}
              y2={py(load + friction(rpm))}
              className="inversor__load"
            />
            {point && (
              <circle
                cx={px(rpm)}
                cy={py(load + friction(rpm))}
                r={5}
                className="inversor__point"
              />
            )}
          </svg>
          <figcaption className="lw__note">
            Linha cheia: o motor na frequência escolhida. Tracejada clara: a 60 Hz. Linha
            horizontal: a carga com os atritos. O ponto é onde o motor trabalha.
          </figcaption>
        </figure>

        <div
          className={`lw__status inversor__status ${stalled ? 'lw__status--danger' : 'lw__status--ok'}`}
          aria-live="polite"
        >
          <span className="lw__status-dot" aria-hidden="true" />
          <p>{summary}</p>
        </div>
      </div>
    </section>
  );
}
