/*
 * Lesson 31.3: the battery through six orbits. Every eclipse takes a bite,
 * every sunny stretch has to give it back. The depth of each bite decides how
 * many years the battery lasts.
 */
import { useId, useState } from 'react';
import { formatNumber } from '../m00/formato';
import { CAPACITIES_WH, runBattery, type BatterySetup } from './bateria';
import '../m00/widget.css';
import './m31.css';

const W = 480;
const H = 180;
const X0 = 36;
const X1 = W - 10;
const Y0 = 16;
const Y1 = H - 26;

export default function BateriaNaOrbita() {
  const titleId = useId();
  const [s, setS] = useState<BatterySetup>({ capacityWh: 20, sunW: 7.3, loadW: 4, hKm: 500 });
  const set = (next: Partial<BatterySetup>) => setS({ ...s, ...next });
  const r = runBattery(s);
  const tEnd = r.t.at(-1)!;
  const x = (t: number) => X0 + (t / tEnd) * (X1 - X0);
  const y = (soc: number) => Y1 - soc * (Y1 - Y0);
  const curve = r.t.map((t, i) => `${x(t).toFixed(1)},${y(r.soc[i]!).toFixed(1)}`).join(' ');
  const state = r.flat || r.balanceWh < 0 ? 'falta' : r.dod > 0.3 ? 'fundo' : 'ok';

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Bateria</p>
        <h3 className="lw__title" id={titleId}>
          Seis voltas na vida da bateria
        </h3>
        <p className="lw__lead">
          Cada volta começa ao sol. A vida estimada usa uma regra típica de células de lítio e não
          conta o frio nem o calor.
        </p>
      </div>
      <div className="lw__body">
        <fieldset className="lw__group">
          <legend className="lw__legend">Capacidade da bateria</legend>
          <div className="lw__choices">
            {CAPACITIES_WH.map((c) => (
              <label key={c} className="lw__choice">
                <input
                  type="radio"
                  name={`${titleId}-cap`}
                  checked={s.capacityWh === c}
                  onChange={() => set({ capacityWh: c })}
                />
                {c} Wh
              </label>
            ))}
          </div>
        </fieldset>
        <div className="lw__controls lw__controls--cols">
          <label className="lw__group">
            <span className="lw__legend">Células ao sol</span>
            <input
              type="range"
              min={1}
              max={20}
              step={0.1}
              value={s.sunW}
              onChange={(e) => set({ sunW: Number(e.target.value) })}
            />
            <output>{formatNumber(s.sunW, 1)} W</output>
          </label>
          <label className="lw__group">
            <span className="lw__legend">Consumo</span>
            <input
              type="range"
              min={0.5}
              max={12}
              step={0.1}
              value={s.loadW}
              onChange={(e) => set({ loadW: Number(e.target.value) })}
            />
            <output>{formatNumber(s.loadW, 1)} W</output>
          </label>
          <label className="lw__group">
            <span className="lw__legend">Altitude</span>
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
        </div>
        <svg
          className="m31__tela"
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={`Carga da bateria ao longo de seis voltas. No fim, ${formatNumber(r.soc.at(-1)! * 100, 0)} %; cada eclipse tira ${formatNumber(r.dod * 100, 0)} % da carga.`}
        >
          {r.eclipses.map(([a, b], i) => (
            <rect
              key={i}
              className="m31__eclipse"
              x={x(a)}
              y={Y0}
              width={x(b) - x(a)}
              height={Y1 - Y0}
            />
          ))}
          {[0, 0.5, 1].map((v) => (
            <g key={v}>
              <line className="m31__grade" x1={X0} x2={X1} y1={y(v)} y2={y(v)} />
              <text x={4} y={y(v) + 4}>
                {v * 100} %
              </text>
            </g>
          ))}
          <polyline className="m31__curva" points={curve} />
          <text x={X0} y={H - 8}>
            faixas azuis: eclipse; {formatNumber(tEnd / 60, 1)} horas no total
          </text>
        </svg>
        <div className="m31__numeros">
          <p className="m31__numero">
            <span>Profundidade de descarga</span>
            <strong data-dod>{formatNumber(r.dod * 100, 0)} %</strong>
          </p>
          <p className="m31__numero">
            <span>Saldo por volta</span>
            <strong>{formatNumber(r.balanceWh, 2)} Wh</strong>
          </p>
          <p className="m31__numero">
            <span>Ciclos por ano</span>
            <strong>{formatNumber(r.cyclesPerYear, 0)}</strong>
          </p>
          <p className="m31__numero">
            <span>Vida estimada</span>
            <strong data-vida>
              {state === 'falta'
                ? '—'
                : r.lifeYears > 30
                  ? 'mais de 30 anos'
                  : `${formatNumber(r.lifeYears, 1)} anos`}
            </strong>
          </p>
        </div>
        <div role="status" data-bateria={state}>
          {state === 'falta' ? (
            <p className="lw__status lw__status--danger">
              <strong>A bateria não volta a encher.</strong> O sol não repõe o que o eclipse tira: a
              carga desce a cada volta, até o satélite desligar.
            </p>
          ) : state === 'fundo' ? (
            <p className="lw__status lw__status--warn">
              <strong>Funciona, mas descarrega fundo.</strong> Com {formatNumber(r.dod * 100, 0)} %
              por volta, a bateria dura pouco: são mais de 5.000 ciclos por ano.
            </p>
          ) : (
            <p className="lw__status lw__status--ok">
              <strong>Equilibrado.</strong> Cada eclipse tira {formatNumber(r.dod * 100, 0)} % e o
              sol devolve tudo na volta seguinte.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
