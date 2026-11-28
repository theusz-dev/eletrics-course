/*
 * Lesson 6.4: build the impedance triangle of a series R, L, C branch. Pick
 * one of the examples of the lesson or move the sliders; the triangle, Z, the
 * current and the phase update, and two cycles of voltage and current show
 * the lag (or lead) in time. Formulas in ./reatancia.ts.
 */
import { useId, useState } from 'react';
import { formatNumber } from '../m00/formato';
import { capacitiveReactance, inductiveReactance, seriesImpedance } from './reatancia';
import '../m00/widget.css';
import './triangulo-impedancia.css';

interface Preset {
  id: string;
  label: string;
  r: number;
  /** mH */
  l: number;
  /** µF, 0 = no capacitor */
  c: number;
  f: number;
  v: number;
}

const PRESETS: Preset[] = [
  { id: 'bobina', label: 'Bobina da simulação', r: 2, l: 100, c: 0, f: 60, v: 7.07 },
  { id: 'motor', label: 'Enrolamento do motor', r: 30, l: 66, c: 0, f: 60, v: 127 },
  { id: 'motor-cap', label: 'Enrolamento + capacitor', r: 30, l: 66, c: 40, f: 60, v: 127 },
  { id: 'fonte', label: 'Fonte capacitiva', r: 100, l: 0, c: 0.33, f: 60, v: 127 },
];

/** Slider positions for the capacitor (µF); 0 = none. */
const C_STEPS = [0, 0.33, 1, 2.2, 4.7, 10, 22, 40, 47, 100];

const n = (v: number, d = 1) => formatNumber(Number(v.toFixed(d)), d);
const ohms = (v: number) => (v >= 1000 ? `${n(v / 1000, 2)} kΩ` : `${n(v, v < 10 ? 2 : 1)} Ω`);
const amps = (a: number) => (a < 1 ? `${n(a * 1000, a < 0.1 ? 1 : 0)} mA` : `${n(a, 2)} A`);

/* Triangle drawing (viewBox 0 0 300 220): R to the right, X up (coil) or down (capacitor). */
const OX = 34;
const OY = 110;
const MAX = 230;
const MAXY = 92;

export default function TrianguloImpedancia() {
  const id = useId();
  const [preset, setPreset] = useState('motor');
  const [r, setR] = useState(30);
  const [l, setL] = useState(66);
  const [cStep, setCStep] = useState(0);
  const [f, setF] = useState(60);
  const [v, setV] = useState(127);

  const c = C_STEPS[cStep]!;
  const choose = (p: Preset) => {
    setPreset(p.id);
    setR(p.r);
    setL(p.l);
    setCStep(Math.max(0, C_STEPS.indexOf(p.c)));
    setF(p.f);
    setV(p.v);
  };
  const edit =
    <T,>(set: (x: T) => void) =>
    (x: T) => {
      set(x);
      setPreset('');
    };

  const xl = inductiveReactance(f, l / 1000);
  const xc = c > 0 ? capacitiveReactance(f, c * 1e-6) : 0;
  const x = xl - xc;
  const { z, phase } = seriesImpedance(r, x);
  const i = v / z;

  // Scale so the triangle fits.
  const k = Math.min(MAX / Math.max(r, 1e-9), MAXY / Math.max(Math.abs(x), 1e-9));
  const rx = OX + r * k;
  const xy = OY - x * k;

  const kind =
    Math.abs(phase) < 3
      ? 'quase só resistência: corrente em fase'
      : phase > 0
        ? `comporta-se como bobina: a corrente atrasa ${n(phase, 1)}°`
        : `comporta-se como capacitor: a corrente adianta ${n(-phase, 1)}°`;

  // Two cycles of v and i, both normalised; i shifted by the phase.
  const wave = (shift: number) =>
    Array.from({ length: 121 }, (_, s) => {
      const t = s / 120;
      const y = Math.sin(t * 4 * Math.PI - (shift * Math.PI) / 180);
      return `${s === 0 ? 'M' : 'L'}${(10 + t * 280).toFixed(1)} ${(45 - y * 32).toFixed(1)}`;
    }).join(' ');

  return (
    <section className="lw tri-imp" aria-labelledby={`${id}-titulo`}>
      <header className="lw__head">
        <p className="lw__kicker">Explore</p>
        <h3 id={`${id}-titulo`} className="lw__title">
          Monte o triângulo da impedância
        </h3>
        <p className="lw__lead">
          Escolha um dos exemplos da aula ou mexa na resistência, na bobina, no capacitor e na
          frequência. Veja a hipotenusa mudar e a corrente atrasar ou adiantar.
        </p>
      </header>

      <div className="lw__body">
        <fieldset className="lw__group">
          <legend className="lw__legend">Exemplos</legend>
          <div className="lw__choices">
            {PRESETS.map((p) => (
              <label key={p.id} className="lw__choice">
                <input
                  type="radio"
                  name={`${id}-ex`}
                  checked={preset === p.id}
                  onChange={() => choose(p)}
                />
                {p.label}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="lw__controls tri-imp__sliders">
          <Slider
            label="Resistência"
            value={r}
            text={ohms(r)}
            min={1}
            max={200}
            step={1}
            onChange={edit(setR)}
          />
          <Slider
            label="Bobina"
            value={l}
            text={l === 0 ? 'sem bobina' : `${n(l, 0)} mH`}
            min={0}
            max={200}
            step={1}
            onChange={edit(setL)}
          />
          <Slider
            label="Capacitor"
            value={cStep}
            text={c === 0 ? 'sem capacitor' : `${formatNumber(c, 2)} µF`}
            min={0}
            max={C_STEPS.length - 1}
            step={1}
            onChange={edit(setCStep)}
          />
          <Slider
            label="Frequência"
            value={f}
            text={`${n(f, 0)} Hz`}
            min={10}
            max={1000}
            step={10}
            onChange={edit(setF)}
          />
        </div>

        <div className="tri-imp__figs">
          <svg
            viewBox="0 0 300 220"
            className="tri-imp__svg"
            role="img"
            aria-label={`Triângulo: resistência ${ohms(r)}, reatância ${ohms(Math.abs(x))} ${x >= 0 ? 'indutiva' : 'capacitiva'}, impedância ${ohms(z)}, ângulo ${n(Math.abs(phase), 1)} graus.`}
          >
            <line x1={OX - 10} y1={OY} x2={290} y2={OY} className="tri-imp__eixo" />
            <text x={292} y={OY + 4} className="tri-imp__eixo-txt" textAnchor="end" dy="14">
              R
            </text>
            <text x={OX - 14} y={14} className="tri-imp__eixo-txt">
              +X (bobina)
            </text>
            <text x={OX - 14} y={214} className="tri-imp__eixo-txt">
              −X (capacitor)
            </text>
            <line x1={OX} y1={8} x2={OX} y2={212} className="tri-imp__eixo" />
            <line x1={OX} y1={OY} x2={rx} y2={OY} className="tri-imp__r" />
            <line
              x1={rx}
              y1={OY}
              x2={rx}
              y2={xy}
              className="tri-imp__x"
              data-cap={x < 0 || undefined}
            />
            <line x1={OX} y1={OY} x2={rx} y2={xy} className="tri-imp__z" />
            {Math.abs(phase) > 2 && (
              <path
                d={`M${OX + 26} ${OY} A26 26 0 0 ${x > 0 ? 0 : 1} ${OX + 26 * Math.cos((phase * Math.PI) / 180)} ${OY - 26 * Math.sin((phase * Math.PI) / 180)}`}
                className="tri-imp__ang"
              />
            )}
            <text
              x={(OX + rx) / 2}
              y={OY + (x >= 0 ? 16 : -8)}
              textAnchor="middle"
              className="tri-imp__lbl"
            >
              R = {ohms(r)}
            </text>
            <text
              x={rx + 6}
              y={(OY + xy) / 2 + 4}
              className="tri-imp__lbl"
              textAnchor={rx > 220 ? 'end' : 'start'}
              dx={rx > 220 ? -12 : 0}
            >
              X = {ohms(Math.abs(x))}
            </text>
            <text
              x={(OX + rx) / 2 - 6}
              y={(OY + xy) / 2 + (x >= 0 ? -8 : 16)}
              textAnchor="end"
              className="tri-imp__lbl tri-imp__lbl--z"
            >
              Z = {ohms(z)}
            </text>
          </svg>

          <svg
            viewBox="0 0 300 90"
            className="tri-imp__svg"
            role="img"
            aria-label={`Dois ciclos da tensão e da corrente: a corrente ${phase > 3 ? 'atrasa' : phase < -3 ? 'adianta' : 'fica em fase'}.`}
          >
            <line x1="10" y1="45" x2="290" y2="45" className="tri-imp__eixo" />
            <path d={wave(0)} className="tri-imp__v" />
            <path d={wave(phase)} className="tri-imp__i" />
            <text x="14" y="10" className="tri-imp__leg tri-imp__leg--v">
              tensão
            </text>
            <text x="70" y="10" className="tri-imp__leg tri-imp__leg--i">
              corrente
            </text>
          </svg>
        </div>

        <div className="lw__output tri-imp__saida">
          <div>
            <span className="lw__value-label">Impedância</span>
            <span className="lw__value">{ohms(z)}</span>
          </div>
          <div>
            <span className="lw__value-label">Corrente em {formatNumber(v, 2)} V</span>
            <span className="lw__value">{amps(i)}</span>
          </div>
          <div>
            <span className="lw__value-label">Defasagem</span>
            <span className="lw__value">{n(Math.abs(phase), 1)}°</span>
          </div>
          <p className="lw__note" aria-live="polite">
            X<sub>L</sub> = {ohms(xl)}
            {c > 0 && (
              <>
                , X<sub>C</sub> = {ohms(xc)}
              </>
            )}
            . O ramo {kind}.
          </p>
        </div>
      </div>
    </section>
  );
}

function Slider({
  label,
  value,
  text,
  min,
  max,
  step,
  onChange,
}: {
  label: string;
  value: number;
  text: string;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
}) {
  return (
    <label className="lw__range">
      <span className="lw__range-head">
        <span>{label}</span>
        <span className="num">{text}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={text}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  );
}
