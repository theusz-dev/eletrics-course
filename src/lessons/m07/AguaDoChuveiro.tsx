/*
 * Lesson 7.8: the same shower, more or less water. Pick the switch position,
 * the flow and the temperature of the cold water; the water comes out
 * ΔT = P / (ṁ·c) hotter. The drops fall faster with more flow and change
 * colour with the temperature. Maths in ./chuveiro-agua.ts.
 */
import { useId, useState, type CSSProperties } from 'react';
import { formatMoney, formatNumber } from '../m00/formato';
import { SETTINGS, VOLTAGE, bathEnergy, feel, temperatureRise } from './chuveiro-agua';
import '../m00/widget.css';
import './agua-do-chuveiro.css';

const INLETS = [
  { c: 15, label: 'Inverno no Sul (15 °C)' },
  { c: 20, label: 'Meia-estação (20 °C)' },
  { c: 25, label: 'Verão (25 °C)' },
];

/** Typical residential tariff with taxes (R$/kWh). */
const TARIFF = 0.9;

const n = (v: number, d = 1) => formatNumber(Number(v.toFixed(d)), d);

/** Blue (cold) to red (hot), through the site's own hue range. */
function waterColor(celsius: number): string {
  const t = Math.min(1, Math.max(0, (celsius - 15) / 35));
  const hue = 210 - t * 200;
  return `hsl(${hue.toFixed(0)} 75% 52%)`;
}

const DROPS = [
  { x: 92, delay: 0 },
  { x: 104, delay: 0.35 },
  { x: 116, delay: 0.15 },
  { x: 128, delay: 0.5 },
  { x: 140, delay: 0.25 },
  { x: 152, delay: 0.6 },
  { x: 98, delay: 0.7 },
  { x: 146, delay: 0.85 },
];

export default function AguaDoChuveiro() {
  const id = useId();
  const [setting, setSetting] = useState<'inverno' | 'verao'>('inverno');
  const [flow, setFlow] = useState(4);
  const [inlet, setInlet] = useState(20);
  const [minutes, setMinutes] = useState(10);

  const watts = SETTINGS.find((s) => s.id === setting)!.watts;
  const rise = temperatureRise(watts, flow);
  const out = inlet + rise;
  const kwh = bathEnergy(watts, minutes);
  const amps = watts / VOLTAGE;
  const fall = 1.6 / Math.sqrt(flow);

  return (
    <section className="lw chuveiro-agua" aria-labelledby={`${id}-titulo`}>
      <header className="lw__head">
        <p className="lw__kicker">Explore</p>
        <h3 id={`${id}-titulo`} className="lw__title">
          Quanto a água esquenta
        </h3>
        <p className="lw__lead">
          Toda a potência da resistência vai para a água que passa por ela. Abra mais o registro e a
          mesma potência se divide por mais água: ela sai menos quente.
        </p>
      </header>

      <div className="lw__body chuveiro-agua__corpo">
        <div className="chuveiro-agua__controles">
          <fieldset className="lw__group">
            <legend className="lw__legend">Chave do chuveiro ({n(VOLTAGE, 0)} V)</legend>
            <div className="lw__choices">
              {SETTINGS.map((s) => (
                <label key={s.id} className="lw__choice">
                  <input
                    type="radio"
                    name={`${id}-chave`}
                    checked={setting === s.id}
                    onChange={() => setSetting(s.id)}
                  />
                  {s.label}: {formatNumber(s.watts, 0)} W
                </label>
              ))}
            </div>
          </fieldset>
          <label className="lw__range">
            <span className="lw__range-head">
              <span>Vazão (registro)</span>
              <span className="num">{n(flow)} L/min</span>
            </span>
            <input
              type="range"
              min={2}
              max={10}
              step={0.5}
              value={flow}
              aria-valuetext={`${n(flow)} litros por minuto`}
              onChange={(e) => setFlow(Number(e.target.value))}
            />
          </label>
          <fieldset className="lw__group">
            <legend className="lw__legend">Água que chega da caixa</legend>
            <div className="lw__choices lw__choices--stack">
              {INLETS.map((i) => (
                <label key={i.c} className="lw__choice">
                  <input
                    type="radio"
                    name={`${id}-entrada`}
                    checked={inlet === i.c}
                    onChange={() => setInlet(i.c)}
                  />
                  {i.label}
                </label>
              ))}
            </div>
          </fieldset>
          <label className="lw__range">
            <span className="lw__range-head">
              <span>Tempo de banho</span>
              <span className="num">{n(minutes, 0)} min</span>
            </span>
            <input
              type="range"
              min={5}
              max={30}
              step={1}
              value={minutes}
              aria-valuetext={`${n(minutes, 0)} minutos`}
              onChange={(e) => setMinutes(Number(e.target.value))}
            />
          </label>
        </div>

        <svg
          viewBox="0 0 240 230"
          className="chuveiro-agua__svg"
          role="img"
          aria-label={`A água sai a ${n(out, 0)} °C, ${feel(out)}.`}
          style={{ '--agua': waterColor(out), '--queda': `${fall.toFixed(2)}s` } as CSSProperties}
        >
          <path d="M60 18 H150 Q162 18 162 30 V44" className="chuveiro-agua__cano" />
          <rect
            x="78"
            y="44"
            width="88"
            height="22"
            rx="8"
            className="chuveiro-agua__corpo-chuveiro"
          />
          <rect x="84" y="66" width="76" height="6" rx="3" className="chuveiro-agua__crivo" />
          {DROPS.map((d) => (
            <line
              key={d.x}
              x1={d.x}
              x2={d.x - 2}
              y1="78"
              y2="92"
              className="chuveiro-agua__gota"
              style={{ animationDelay: `${(d.delay * fall).toFixed(2)}s` }}
            />
          ))}
          <g transform="translate(206 40)">
            <rect x="-7" y="0" width="14" height="150" rx="7" className="chuveiro-agua__termo" />
            <rect
              x="-4"
              y={150 - Math.min(146, ((out - 10) / 50) * 146)}
              width="8"
              height={Math.min(146, ((out - 10) / 50) * 146)}
              rx="4"
              className="chuveiro-agua__mercurio"
            />
            <circle cx="0" cy="160" r="12" className="chuveiro-agua__mercurio" />
            {[20, 30, 40, 50].map((t) => (
              <g key={t} transform={`translate(0 ${150 - ((t - 10) / 50) * 146})`}>
                <line x1="-12" x2="-7" y1="0" y2="0" className="chuveiro-agua__escala" />
                <text x="-15" y="4" textAnchor="end" className="chuveiro-agua__escala-txt">
                  {t}
                </text>
              </g>
            ))}
          </g>
        </svg>

        <div className="lw__output chuveiro-agua__saida">
          <div>
            <span className="lw__value-label">A água sai a</span>
            <span className="lw__value">{n(out, 0)} °C</span>
          </div>
          <div>
            <span className="lw__value-label">Aquecimento</span>
            <span className="lw__value">+{n(rise, 1)} °C</span>
          </div>
          <div>
            <span className="lw__value-label">Corrente</span>
            <span className="lw__value">{n(amps, 1)} A</span>
          </div>
          <div>
            <span className="lw__value-label">Banho de {n(minutes, 0)} min</span>
            <span className="lw__value">{n(kwh, 2)} kWh</span>
          </div>
          <p className="lw__note" aria-live="polite">
            Água {feel(out)}. {formatNumber(watts, 0)} W ÷ ({n(flow)} L/min ÷ 60 × 4.186) ={' '}
            {n(rise, 1)} °C a mais. Esse banho custa uns {formatMoney(kwh * TARIFF)}, com a tarifa
            típica de R$ 0,90 por kWh.
          </p>
        </div>
      </div>
    </section>
  );
}
