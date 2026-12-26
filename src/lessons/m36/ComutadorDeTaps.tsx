/*
 * Lesson 36.3: the 138/13,8 kV transformer of a substation over a day. Move
 * the clock, change the tap by hand or let the automatic regulator do it,
 * and keep the 13,8 kV bus inside the adequate band.
 */
import { useId, useState } from 'react';
import { formatNumber } from '../m00/formato';
import {
  autoTap,
  BAND,
  busStatus,
  busVoltage,
  LOAD_CURVE,
  losses,
  RATED_MVA,
  TAP_MAX,
  TAP_STEP,
} from './taps';
import '../m00/widget.css';
import './m36.css';

const W = 640;
const H = 200;
const V_MIN = 0.88;
const V_MAX = 1.08;
const px = (h: number) => 40 + (h * (W - 60)) / 23;
const py = (v: number) => 20 + ((V_MAX - v) / (V_MAX - V_MIN)) * (H - 50);

const STATUS = {
  baixa: {
    cls: 'lw__status--danger',
    text: 'Tensão baixa: abaixo da faixa adequada, motores esquentam e as casas no fim dos alimentadores recebem menos ainda.',
  },
  adequada: { cls: 'lw__status--ok', text: 'Tensão dentro da faixa adequada.' },
  alta: {
    cls: 'lw__status--danger',
    text: 'Tensão alta: acima da faixa adequada, lâmpadas e fontes sofrem e a vida útil dos aparelhos cai.',
  },
} as const;

const kv = (pu: number) => `${formatNumber(13.8 * pu, 2)} kV`;

export default function ComutadorDeTaps() {
  const titleId = useId();
  const [hour, setHour] = useState(19);
  const [auto, setAuto] = useState(false);
  const [manual, setManual] = useState(0);
  const [hot, setHot] = useState(false);
  const scale = hot ? 1.2 : 1;
  const tapFor = (h: number) => (auto ? autoTap(h, scale) : manual);
  const tap = tapFor(hour);
  const v = busVoltage(hour, tap, scale);
  const status = busStatus(v);
  const s = STATUS[status];
  const load = LOAD_CURVE[hour]! * scale;
  const l = losses(load);
  const curve = LOAD_CURVE.map(
    (_, h) => `${h ? 'L' : 'M'}${px(h)},${py(busVoltage(h, tapFor(h), scale))}`,
  ).join(' ');

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Subestação de distribuição</p>
        <h3 className="lw__title" id={titleId}>
          Segure os 13,8 kV ao longo do dia
        </h3>
        <p className="lw__lead">
          O transformador de {RATED_MVA} MVA abaixa 138 kV para 13,8 kV. Quanto mais carga, mais a
          tensão cai dentro dele. Cada tap muda a relação em {formatNumber(TAP_STEP * 100, 2)} %.
        </p>
      </div>
      <div className="lw__body">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="m36__tela"
          role="img"
          aria-label={`Tensão na barra de 13,8 kV ao longo do dia. Às ${hour} h: ${kv(v)}, ${formatNumber(v * 100, 1)} % da nominal.`}
        >
          <rect
            x={px(0)}
            y={py(BAND.max)}
            width={px(23) - px(0)}
            height={py(BAND.min) - py(BAND.max)}
            className="m36__faixa"
          />
          {[0.9, 0.95, 1, 1.05].map((g) => (
            <g key={g}>
              <line x1={px(0)} x2={px(23)} y1={py(g)} y2={py(g)} className="m36__grade" />
              <text x={px(0) - 4} y={py(g) + 4} textAnchor="end">
                {formatNumber(g, 2)}
              </text>
            </g>
          ))}
          {[0, 6, 12, 18, 23].map((h) => (
            <text key={h} x={px(h)} y={H - 10} textAnchor="middle">
              {h} h
            </text>
          ))}
          <path d={curve} className="m36__curva" />
          <line x1={px(hour)} x2={px(hour)} y1={14} y2={H - 26} className="m36__marca" />
          <circle cx={px(hour)} cy={py(v)} r={6} className="m36__perigo" />
          <text x={px(0) + 6} y={py(BAND.max) - 5}>
            Faixa adequada
          </text>
        </svg>
        <div className="lw__controls lw__controls--cols">
          <label className="lw__group">
            <span className="lw__legend">Hora do dia</span>
            <input
              type="range"
              min={0}
              max={23}
              step={1}
              value={hour}
              onChange={(e) => setHour(Number(e.target.value))}
            />
            <output>{hour} h</output>
          </label>
          <label className="lw__group">
            <span className="lw__legend">Tap (manual)</span>
            <input
              type="range"
              min={-TAP_MAX}
              max={TAP_MAX}
              step={1}
              value={auto ? tap : manual}
              disabled={auto}
              onChange={(e) => setManual(Number(e.target.value))}
            />
            <output>
              {tap > 0 ? '+' : ''}
              {tap} ({tap >= 0 ? '+' : '−'}
              {formatNumber(Math.abs(tap) * TAP_STEP * 100, 2)} %)
            </output>
          </label>
        </div>
        <div className="lw__controls">
          <label className="lw__check">
            <input type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} />
            Regulador automático de tensão ligado
          </label>
          <label className="lw__check">
            <input type="checkbox" checked={hot} onChange={(e) => setHot(e.target.checked)} />
            Dia de calor forte (20 % mais carga)
          </label>
        </div>
        <div className="m36__numeros">
          <p className="m36__numero">
            <span>Carga</span>
            <strong>{formatNumber(load * 100, 0)} %</strong>
          </p>
          <p className="m36__numero">
            <span>Barra de 13,8 kV</span>
            <strong data-barra={status}>{kv(v)}</strong>
          </p>
          <p className="m36__numero">
            <span>Perdas no ferro</span>
            <strong>{formatNumber(l.iron, 0)} kW</strong>
          </p>
          <p className="m36__numero">
            <span>Perdas no cobre</span>
            <strong>{formatNumber(l.copper, 0)} kW</strong>
          </p>
          <p className="m36__numero">
            <span>Rendimento</span>
            <strong>{formatNumber(l.efficiency * 100, 2)} %</strong>
          </p>
        </div>
        <div role="status">
          <p className={`lw__status ${s.cls}`}>{s.text}</p>
          {load > 1 && (
            <p className="lw__note">
              Acima de 100 % da potência nominal: o óleo esquenta e o transformador só aguenta por
              algumas horas.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
