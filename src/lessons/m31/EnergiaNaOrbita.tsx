/*
 * Lesson 31.2: does the sun pay the satellite's bills? Choose the body, the
 * cells and the attitude, the orbit and what the equipment uses. The bars
 * compare the power in the sun, the average over the orbit and the load.
 */
import { useId, useState } from 'react';
import { formatNumber } from '../m00/formato';
import { ATTITUDES, CELLS, CONFIGS, powerBudget, type PowerSetup } from './energia';
import '../m00/widget.css';
import './m31.css';

const W = 480;
const H = 120;

export default function EnergiaNaOrbita() {
  const titleId = useId();
  const [s, setS] = useState<PowerSetup>({
    config: '3u',
    cell: 'tripla',
    attitude: 'girando',
    hKm: 500,
    loadW: 4,
  });
  const set = (next: Partial<PowerSetup>) => setS({ ...s, ...next });
  const b = powerBudget(s);
  const top = Math.max(b.sunW, s.loadW, 1) * 1.1;
  const bar = (v: number) => (v / top) * (W - 150);
  const rows = [
    { label: 'Ao sol', value: b.sunW, cls: 'm31__raia m31__raia--b' },
    { label: 'Média da volta', value: b.averageW, cls: 'm31__raia' },
    { label: 'Consumo', value: s.loadW, cls: 'm31__raia m31__raia--c' },
  ];

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Balanço de energia</p>
        <h3 className="lw__title" id={titleId}>
          O sol paga a conta?
        </h3>
        <p className="lw__lead">
          Células típicas de 26,6 cm², no começo da vida, com 15 % de perdas por temperatura, fiação
          e envelhecimento.
        </p>
      </div>
      <div className="lw__body">
        <div className="lw__controls lw__controls--cols">
          <label className="lw__field">
            <span className="lw__legend">Satélite</span>
            <select
              value={s.config}
              onChange={(e) => set({ config: e.target.value as PowerSetup['config'] })}
            >
              {CONFIGS.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.label}
                </option>
              ))}
            </select>
          </label>
          <label className="lw__field">
            <span className="lw__legend">Células</span>
            <select
              value={s.cell}
              onChange={(e) => set({ cell: e.target.value as PowerSetup['cell'] })}
            >
              {CELLS.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.label}
                </option>
              ))}
            </select>
          </label>
          <label className="lw__field">
            <span className="lw__legend">Atitude</span>
            <select
              value={s.attitude}
              onChange={(e) => set({ attitude: e.target.value as PowerSetup['attitude'] })}
            >
              {ATTITUDES.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.label}
                </option>
              ))}
            </select>
          </label>
          <label className="lw__group">
            <span className="lw__legend">Altitude da órbita</span>
            <input
              type="range"
              min={300}
              max={1200}
              step={10}
              value={s.hKm}
              onChange={(e) => set({ hKm: Number(e.target.value) })}
            />
            <output>{formatNumber(s.hKm, 0)} km</output>
          </label>
          <label className="lw__group">
            <span className="lw__legend">Consumo médio dos equipamentos</span>
            <input
              type="range"
              min={0.5}
              max={25}
              step={0.5}
              value={s.loadW}
              onChange={(e) => set({ loadW: Number(e.target.value) })}
            />
            <output>{formatNumber(s.loadW, 1)} W</output>
          </label>
        </div>
        <svg
          className="m31__tela"
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={`Ao sol, as células dão ${formatNumber(b.sunW, 1)} W; na média da volta, contando o eclipse, ${formatNumber(b.averageW, 1)} W; os equipamentos usam ${formatNumber(s.loadW, 1)} W.`}
        >
          {rows.map((r, i) => (
            <g key={r.label}>
              <text x={8} y={28 + i * 34}>
                {r.label}
              </text>
              <line
                x1={110}
                x2={110 + bar(r.value)}
                y1={24 + i * 34}
                y2={24 + i * 34}
                className={r.cls}
                style={{ strokeWidth: 14 }}
              />
              <text x={116 + bar(r.value)} y={28 + i * 34}>
                {formatNumber(r.value, 1)} W
              </text>
            </g>
          ))}
        </svg>
        <div className="m31__numeros">
          <p className="m31__numero">
            <span>Ao sol</span>
            <strong data-sol>{formatNumber(b.sunW, 1)} W</strong>
          </p>
          <p className="m31__numero">
            <span>Tempo na sombra</span>
            <strong>{formatNumber(b.eclipseFraction * 100, 0)} %</strong>
          </p>
          <p className="m31__numero">
            <span>Média da volta</span>
            <strong data-media>{formatNumber(b.averageW, 1)} W</strong>
          </p>
          <p className="m31__numero">
            <span>Sobra</span>
            <strong data-sobra>{formatNumber(b.balanceW, 1)} W</strong>
          </p>
        </div>
        <div
          role="status"
          data-balanco={b.balanceW >= 0.5 ? 'ok' : b.balanceW >= 0 ? 'justo' : 'falta'}
        >
          {b.balanceW >= 0.5 ? (
            <p className="lw__status lw__status--ok">
              <strong>Fecha a conta</strong>, com {formatNumber(b.balanceW, 1)} W de sobra na média,
              para carregar a bateria e para as células envelhecerem.
            </p>
          ) : b.balanceW >= 0 ? (
            <p className="lw__status lw__status--warn">
              <strong>No limite.</strong> Qualquer perda a mais, ou alguns anos de radiação nas
              células, e a bateria não enche mais.
            </p>
          ) : (
            <p className="lw__status lw__status--danger">
              <strong>Falta energia:</strong> {formatNumber(-b.balanceW, 1)} W na média. A bateria
              desce um pouco a cada volta até o satélite desligar. Abra painéis, aponte para o sol
              ou corte consumo.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
