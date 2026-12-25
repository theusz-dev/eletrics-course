/*
 * Lesson 27.8: hot air station. Choose the part, set temperature, air flow
 * and distance, decide on flux, preheater and kapton tape, start the air and
 * pull the part with the tweezers when the solder melts.
 */
import { useEffect, useId, useState } from 'react';
import { formatNumber } from '../m00/formato';
import {
  BOARD_LIMIT,
  meltPoint,
  PARTS,
  PLASTIC_LIMIT,
  PROBLEMS,
  pull,
  temperatures,
  type Outcome,
  type PartId,
  type Settings,
} from './arquente';
import '../m00/widget.css';
import './m27.css';

const END = 90;
const TICK = 0.1;
/** Simulated seconds per real second. */
const SPEED = 3;
const W = 480;
const H = 200;

const SLIDERS = [
  { key: 'temp', label: 'Temperatura da estação', min: 200, max: 480, step: 10, unit: '°C' },
  { key: 'flow', label: 'Fluxo de ar', min: 1, max: 10, step: 1, unit: '' },
  { key: 'distance', label: 'Distância do bico à placa', min: 2, max: 30, step: 1, unit: 'mm' },
] as const;

export default function ArQuente() {
  const titleId = useId();
  const [s, setS] = useState<Settings>({
    part: 'c0402',
    temp: 350,
    flow: 4,
    distance: 10,
    flux: true,
    preheat: false,
    kapton: false,
  });
  const [running, setRunning] = useState(false);
  const [t, setT] = useState(0);
  const [outcome, setOutcome] = useState<Outcome | undefined>();

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setT((x) => Math.min(x + TICK * SPEED, END)), TICK * 1000);
    return () => window.clearInterval(id);
  }, [running]);

  const change = (next: Partial<Settings>) => {
    setS({ ...s, ...next });
    setRunning(false);
    setT(0);
    setOutcome(undefined);
  };

  // Temperatures only rise with time here, so the peak is the current value.
  const now = temperatures(s, t);
  const melt = meltPoint(s);
  const points = (key: 'part' | 'neighbour') => {
    const list: string[] = [];
    for (let x = 0; x <= t + 1e-9; x += 0.5) {
      list.push(`${px(x)},${py(temperatures(s, x)[key])}`);
    }
    return list.join(' ');
  };

  const start = () => {
    setT(0);
    setOutcome(undefined);
    setRunning(true);
  };
  const grab = () => {
    setRunning(false);
    setOutcome(pull(s, t, now));
  };

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Estação de ar quente</p>
        <h3 className="lw__title" id={titleId}>
          Tire a peça sem estragar a placa
        </h3>
        <p className="lw__lead">
          Ajuste a estação, ligue o ar e puxe com a pinça quando a solda derreter. O tempo corre
          três vezes mais rápido que o relógio.
        </p>
      </div>
      <div className="lw__body">
        <label className="lw__field">
          <span className="lw__legend">Peça</span>
          <select value={s.part} onChange={(e) => change({ part: e.target.value as PartId })}>
            {(Object.entries(PARTS) as [PartId, (typeof PARTS)[PartId]][]).map(([id, p]) => (
              <option key={id} value={id}>
                {p.label}
              </option>
            ))}
          </select>
        </label>
        <div className="lw__controls lw__controls--cols">
          {SLIDERS.map((c) => (
            <label key={c.key} className="lw__group">
              <span className="lw__legend">{c.label}</span>
              <input
                type="range"
                min={c.min}
                max={c.max}
                step={c.step}
                value={s[c.key]}
                onChange={(e) => change({ [c.key]: Number(e.target.value) })}
              />
              <output>
                {formatNumber(s[c.key], 0)}
                {c.unit ? ` ${c.unit}` : ''}
              </output>
            </label>
          ))}
        </div>
        <div className="lw__controls">
          <label className="lw__check">
            <input
              type="checkbox"
              checked={s.flux}
              onChange={(e) => change({ flux: e.target.checked })}
            />
            Fluxo de solda na peça
          </label>
          <label className="lw__check">
            <input
              type="checkbox"
              checked={s.preheat}
              onChange={(e) => change({ preheat: e.target.checked })}
            />
            Pré-aquecedor embaixo da placa (120 °C)
          </label>
          <label className="lw__check">
            <input
              type="checkbox"
              checked={s.kapton}
              onChange={(e) => change({ kapton: e.target.checked })}
            />
            Fita kapton no conector vizinho
          </label>
        </div>
        <svg
          className="m27__grafico"
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={`Temperatura da peça (${formatNumber(now.part, 0)} °C) e do conector vizinho (${formatNumber(now.neighbour, 0)} °C) depois de ${formatNumber(t, 0)} segundos. A solda derrete a ${melt} °C.`}
        >
          {[0, 100, 200, 300].map((c) => (
            <g key={c}>
              <line x1={40} x2={W - 10} y1={py(c)} y2={py(c)} className="m27__grade" />
              <text x={34} y={py(c) + 4} textAnchor="end">
                {c}
              </text>
            </g>
          ))}
          <line x1={40} x2={W - 10} y1={py(melt)} y2={py(melt)} className="m27__limite" />
          <text x={W - 12} y={py(melt) - 4} textAnchor="end">
            solda derrete, {melt} °C
          </text>
          <line
            x1={40}
            x2={W - 10}
            y1={py(BOARD_LIMIT)}
            y2={py(BOARD_LIMIT)}
            className="m27__grade"
          />
          <text x={W - 12} y={py(BOARD_LIMIT) - 4} textAnchor="end">
            limite da placa
          </text>
          {t > 0 && (
            <>
              <polyline className="m27__curva m27__curva--b" points={points('part')} />
              <polyline className="m27__curva m27__curva--c" points={points('neighbour')} />
            </>
          )}
          <text x={4} y={12}>
            °C
          </text>
          <text x={W - 10} y={H - 6} textAnchor="end">
            {END} s
          </text>
        </svg>
        <p className="lw__note">
          Laranja: a solda sob a peça, agora em{' '}
          <strong data-temperatura>{formatNumber(now.part, 0)} °C</strong>. Azul tracejado: o
          conector de plástico a 3 mm, em {formatNumber(now.neighbour, 0)} °C (amolece perto de{' '}
          {PLASTIC_LIMIT} °C). Tempo: {formatNumber(t, 0)} s.
        </p>
        <div className="lw__controls">
          <button type="button" className="lw__btn lw__btn--primary" onClick={start}>
            {t > 0 ? 'Recomeçar' : 'Ligar o ar'}
          </button>
          <button type="button" className="lw__btn" onClick={grab} disabled={t === 0 || !!outcome}>
            Puxar com a pinça
          </button>
        </div>
        <div role="status">
          {outcome &&
            (outcome.ok ? (
              <p className="lw__status lw__status--ok" data-resultado="ok">
                <strong>Saiu limpa.</strong> A solda estava derretida e nada em volta passou do
                limite. Limpe as ilhas com malha e fluxo antes de pôr a peça nova.
              </p>
            ) : (
              <ul className="lw__status lw__status--danger" data-resultado="problema">
                {outcome.problems.map((p) => (
                  <li key={p}>{PROBLEMS[p]}</li>
                ))}
              </ul>
            ))}
        </div>
      </div>
    </section>
  );
}

function px(t: number) {
  return 40 + (t / END) * (W - 50);
}

function py(c: number) {
  return H - 22 - (Math.min(c, 340) / 340) * (H - 36);
}
