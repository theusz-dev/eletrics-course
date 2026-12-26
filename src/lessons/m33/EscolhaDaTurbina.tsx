/*
 * Lesson 33.3: which turbine for which river. A map of head against flow
 * (both on log scales), coloured by the turbine that suits each point, the
 * chosen point, its power and the generator speed and pole count that put the
 * turbine near its design specific speed.
 */
import { useId, useMemo, useState } from 'react';
import { formatNumber, formatSI } from '../m00/formato';
import {
  chooseTurbine,
  hydroPower,
  polesFor,
  specificSpeed,
  syncSpeed,
  TURBINES,
  type TurbineId,
} from './usinas';
import '../m00/widget.css';
import './m33.css';

const W = 480;
const H = 260;
const X0 = 40;
const Y0 = 14;
const PW = W - X0 - 10;
const PH = H - Y0 - 30;
/** log10 ranges: flow 0,01 to 1.000 m³/s, head 1 to 1.000 m. */
const QL = [-2, 3];
const HL = [0, 3];
const EFF = 0.9;

const COLORS: Record<TurbineId, string> = {
  pelton: '#ff6a4a',
  francis: '#48d17a',
  kaplan: '#8ab4ff',
  bulbo: '#c38aff',
  'fluxo-cruzado': '#ffb84a',
};

const PRESETS = [
  { label: 'Itaipu', head: 113, flow: 690 },
  { label: 'Central na serra', head: 400, flow: 4 },
  { label: 'Rio largo da Amazônia', head: 15, flow: 550 },
  { label: 'Sítio com riacho', head: 32, flow: 0.025 },
];

const xOf = (q: number) => X0 + ((Math.log10(q) - QL[0]!) / (QL[1]! - QL[0]!)) * PW;
const yOf = (h: number) => Y0 + PH - ((Math.log10(h) - HL[0]!) / (HL[1]! - HL[0]!)) * PH;

export default function EscolhaDaTurbina() {
  const titleId = useId();
  const [lh, setLh] = useState(Math.log10(113));
  const [lq, setLq] = useState(Math.log10(690));
  const head = 10 ** lh;
  const flow = 10 ** lq;
  const power = hydroPower(flow, head, EFF);
  const turbine = chooseTurbine(head, flow, power);
  const poles = polesFor(turbine, power, head);
  const rpm = syncSpeed(poles);
  const ns = specificSpeed(rpm, power, head);

  const cells = useMemo(() => {
    const out: { x: number; y: number; w: number; h: number; t: TurbineId }[] = [];
    const nx = 40;
    const ny = 24;
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < ny; j++) {
        const q = 10 ** (QL[0]! + ((i + 0.5) / nx) * (QL[1]! - QL[0]!));
        const h = 10 ** (HL[0]! + ((j + 0.5) / ny) * (HL[1]! - HL[0]!));
        out.push({
          x: X0 + (i / nx) * PW,
          y: Y0 + PH - ((j + 1) / ny) * PH,
          w: PW / nx + 0.5,
          h: PH / ny + 0.5,
          t: chooseTurbine(h, q, hydroPower(q, h, EFF)),
        });
      }
    return out;
  }, []);

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Escolha da turbina</p>
        <h3 className="lw__title" id={titleId}>
          Cada rio pede uma turbina
        </h3>
        <p className="lw__lead">
          Mude a queda e a vazão, ou escolha um lugar. As cores mostram a turbina que serve em cada
          ponto do mapa.
        </p>
      </div>
      <div className="lw__body">
        <div className="lw__choices">
          {PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              className="lw__btn"
              onClick={() => {
                setLh(Math.log10(p.head));
                setLq(Math.log10(p.flow));
              }}
            >
              {p.label}
            </button>
          ))}
        </div>
        <div className="lw__controls lw__controls--cols">
          <label className="lw__group">
            <span className="lw__legend">Queda líquida</span>
            <input
              type="range"
              min={HL[0]}
              max={HL[1]}
              step={0.01}
              value={lh}
              aria-valuetext={`${formatNumber(head, head < 10 ? 1 : 0)} m`}
              onChange={(e) => setLh(Number(e.target.value))}
            />
            <output>{formatNumber(head, head < 10 ? 1 : 0)} m</output>
          </label>
          <label className="lw__group">
            <span className="lw__legend">Vazão</span>
            <input
              type="range"
              min={QL[0]}
              max={QL[1]}
              step={0.01}
              value={lq}
              aria-valuetext={`${formatNumber(flow, flow < 1 ? 3 : 0)} m³/s`}
              onChange={(e) => setLq(Number(e.target.value))}
            />
            <output>{formatNumber(flow, flow < 1 ? 3 : 0)} m³/s</output>
          </label>
        </div>
        <svg
          className="m33__tela"
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={`Mapa de queda por vazão. O ponto escolhido, ${formatNumber(head, 0)} m e ${formatNumber(flow, flow < 1 ? 3 : 0)} m³/s, fica na região da turbina ${TURBINES[turbine].label}.`}
        >
          {cells.map((c, k) => (
            <rect
              key={k}
              x={c.x}
              y={c.y}
              width={c.w}
              height={c.h}
              fill={COLORS[c.t]}
              opacity={c.t === turbine ? 0.42 : 0.16}
            />
          ))}
          {[0.01, 0.1, 1, 10, 100, 1000].map((q) => (
            <text key={q} x={xOf(q)} y={H - 12} textAnchor={q === 1000 ? 'end' : 'middle'}>
              {formatNumber(q, 2)}
            </text>
          ))}
          {[1, 10, 100].map((h) => (
            <text key={h} x={X0 - 4} y={yOf(h) + 4} textAnchor="end">
              {formatNumber(h, 0)}
            </text>
          ))}
          <text x={W - 10} y={H - 1} textAnchor="end">
            vazão (m³/s)
          </text>
          <text x={4} y={10}>
            queda (m)
          </text>
          <circle
            cx={xOf(flow)}
            cy={yOf(head)}
            r={6}
            fill="#fff"
            stroke="#0b0d0e"
            strokeWidth={2}
          />
        </svg>
        <ul className="m33__lista" aria-label="Legenda">
          {Object.values(TURBINES).map((t) => (
            <li key={t.id} className="m33__linha">
              <span className="m33__lampada" style={{ background: COLORS[t.id] }} aria-hidden />
              {t.label}
            </li>
          ))}
        </ul>
        <div className="m33__numeros">
          <p className="m33__numero">
            <span>Turbina</span>
            <strong data-turbina={turbine}>{TURBINES[turbine].label}</strong>
          </p>
          <p className="m33__numero">
            <span>Potência (rendimento de 90 %)</span>
            <strong data-potencia>{formatSI(power, 'W')}</strong>
          </p>
          <p className="m33__numero">
            <span>Rotação síncrona</span>
            <strong data-rotacao>{formatNumber(rpm, 1)} rpm</strong>
          </p>
          <p className="m33__numero">
            <span>Polos do gerador</span>
            <strong data-polos>{poles}</strong>
          </p>
          <p className="m33__numero">
            <span>Rotação específica</span>
            <strong>{formatNumber(ns, 0)}</strong>
          </p>
        </div>
        <p className="lw__note">{TURBINES[turbine].note}</p>
      </div>
    </section>
  );
}
