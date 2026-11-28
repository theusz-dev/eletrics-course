/*
 * Lesson 7.3: the breaker in 3D, cut open, with a load you choose. The
 * bimetal heats with (I/In)² and the 60 s time constant of
 * ./disjuntor-curva.ts; the coil trips at once above the curve's magnetic
 * limit. Slow trips run accelerated, and the speed-up is shown.
 */
import { useEffect, useId, useRef, useState } from 'react';
import Viewer from '../../three/core/Viewer';
import { formatNumber } from '../m00/formato';
import {
  K_THERMAL,
  MAGNETIC,
  THERMAL_TAU,
  thermalTripTime,
  tripsInstantly,
  type Curve,
} from './disjuntor-curva';
import '../m00/widget.css';
import './disjuntor-animado.css';

const RATING = 16;

const LOADS = [
  { k: 0.8, text: 'Carga normal' },
  { k: 1.5, text: 'Sobrecarga leve' },
  { k: 3, text: 'Sobrecarga forte' },
  { k: 6, text: 'Partida de motor' },
  { k: 12, text: 'Curto longe do quadro' },
  { k: 40, text: 'Curto perto do quadro' },
];

type Trip = 'termico' | 'magnetico' | null;

interface Sim {
  running: boolean;
  /** Simulated seconds since the load went on. */
  t: number;
  /** Bimetal temperature rise, in units of the trip point (1 = trips). */
  heat: number;
  on: boolean;
  trip: Trip;
  /** Arc shown until this simulated wall time (ms). */
  arcUntil: number;
  plunger: boolean;
}

const START: Sim = {
  running: false,
  t: 0,
  heat: 0,
  on: true,
  trip: null,
  arcUntil: 0,
  plunger: false,
};

const n = (v: number, d = 0) => formatNumber(Number(v.toFixed(d)));

function timeText(s: number): string {
  if (s < 60) return `${n(s, s < 10 ? 1 : 0)} s`;
  const m = Math.floor(s / 60);
  const r = Math.round(s - m * 60);
  return r ? `${m} min ${r} s` : `${m} min`;
}

export default function DisjuntorAnimado({ poster }: { poster?: string }) {
  const id = useId();
  const [curve, setCurve] = useState<Curve>('C');
  const [k, setK] = useState(1.5);
  const [sim, setSim] = useState<Sim>(START);
  const [now, setNow] = useState(0);
  const last = useRef(0);

  const tripTime = thermalTripTime(k);
  const instant = tripsInstantly(k, curve);
  // Slow trips are sped up so they finish in about six seconds.
  const speed = instant
    ? 1
    : Number.isFinite(tripTime)
      ? Math.max(1, tripTime / 6)
      : (5 * THERMAL_TAU) / 8;

  const busy = sim.running || sim.heat > 0.002 || sim.arcUntil > now;
  useEffect(() => {
    if (!busy) return;
    last.current = performance.now();
    const timer = window.setInterval(() => {
      const wall = performance.now();
      const dt = ((wall - last.current) / 1000) * speed;
      last.current = wall;
      setNow(wall);
      setSim((s) => {
        if (s.running) {
          const steady = (k / K_THERMAL) ** 2;
          const heat = steady + (s.heat - steady) * Math.exp(-dt / THERMAL_TAU);
          const t = s.t + dt;
          if (heat >= 1)
            return {
              ...s,
              t,
              heat: 1,
              running: false,
              on: false,
              trip: 'termico',
              arcUntil: wall + 450,
            };
          if (!Number.isFinite(tripTime) && t > 5 * THERMAL_TAU)
            return { ...s, t, heat, running: false };
          return { ...s, t, heat };
        }
        // Cooling while no current flows.
        const heat = s.heat * Math.exp(-dt / THERMAL_TAU);
        return { ...s, heat: heat < 0.002 ? 0 : heat };
      });
    }, 50);
    return () => window.clearInterval(timer);
  }, [busy, speed, k, tripTime]);

  const start = () => {
    const wall = performance.now();
    setNow(wall);
    if (instant) {
      setSim((s) => ({
        ...s,
        running: false,
        t: 0.008,
        on: false,
        trip: 'magnetico',
        plunger: true,
        arcUntil: wall + 600,
      }));
      return;
    }
    setSim((s) => ({ ...s, running: true, t: 0, trip: null, plunger: false }));
  };

  const stopLoad = () => setSim((s) => ({ ...s, running: false }));
  const rearm = () => setSim((s) => ({ ...START, heat: s.heat }));
  const hot = sim.heat > 0.85;

  const k1 = `${n(k * RATING)} A`;
  const status = sim.trip
    ? sim.trip === 'magnetico'
      ? `Desarmou pela bobina, em milésimos de segundo: ${k1} passa do limite magnético da curva ${curve} (${n(MAGNETIC[curve], 1)} × ${RATING} A = ${n(MAGNETIC[curve] * RATING)} A).`
      : `Desarmou pelo bimetal depois de ${timeText(sim.t)}: ele esquentou com ${k1} até se curvar e soltar a trava.`
    : sim.running
      ? Number.isFinite(tripTime)
        ? `Carga de ${k1} ligada há ${timeText(sim.t)}. O bimetal está esquentando.`
        : `Carga de ${k1} ligada há ${timeText(sim.t)}. O bimetal esquenta um pouco e para de esquentar antes do ponto de disparo.`
      : sim.t > 0 && !Number.isFinite(tripTime)
        ? `Com ${k1}, o disjuntor não desarma: abaixo de ${n(K_THERMAL, 1)} × ${RATING} A o bimetal nunca chega ao ponto de disparo.`
        : 'Escolha a carga e ligue.';

  const arc = sim.arcUntil > now;

  return (
    <section className="lw disjuntor3d" aria-labelledby={`${id}-titulo`}>
      <header className="lw__head">
        <p className="lw__kicker">Explore</p>
        <h3 id={`${id}-titulo`} className="lw__title">
          Dentro do disjuntor de {RATING} A
        </h3>
        <p className="lw__lead">
          O disjuntor está aberto ao meio. Escolha uma carga, ligue e veja quem desarma: o bimetal,
          que esquenta devagar, ou a bobina, que puxa o êmbolo na hora.
        </p>
      </header>
      <Viewer
        part="circuit-breaker"
        props={{
          on: sim.on,
          heat: Math.min(1, sim.heat),
          plunger: sim.plunger && !sim.on,
          arc,
          rating: RATING,
          curve,
        }}
        cutaway
        height={380}
        label="Disjuntor termomagnético em corte"
        description="Disjuntor de trilho aberto ao meio: bobina com êmbolo no alto, contatos e câmara de extinção no meio, lâmina bimetálica embaixo."
        poster={poster}
      />
      <div className="lw__body disjuntor3d__painel">
        <fieldset className="lw__group">
          <legend className="lw__legend">Curva</legend>
          <div className="lw__choices">
            {(['B', 'C', 'D'] as Curve[]).map((c) => (
              <label key={c} className="lw__choice">
                <input
                  type="radio"
                  name={`${id}-curva`}
                  checked={curve === c}
                  onChange={() => {
                    setCurve(c);
                    setSim((s) => (s.on ? { ...START, heat: s.heat } : s));
                  }}
                />
                {c} ({n(MAGNETIC[c], 1)} × In)
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset className="lw__group">
          <legend className="lw__legend">Carga</legend>
          <div className="lw__choices disjuntor3d__cargas">
            {LOADS.map((l) => (
              <label key={l.k} className="lw__choice">
                <input
                  type="radio"
                  name={`${id}-carga`}
                  checked={k === l.k}
                  onChange={() => {
                    setK(l.k);
                    setSim((s) => (s.on ? { ...START, heat: s.heat } : s));
                  }}
                />
                {l.text}: {n(l.k * RATING)} A
              </label>
            ))}
          </div>
        </fieldset>
        <div className="lw__controls">
          {sim.on ? (
            sim.running ? (
              <button type="button" className="lw__btn" onClick={stopLoad}>
                Desligar a carga
              </button>
            ) : (
              <button type="button" className="lw__btn lw__btn--primary" onClick={start}>
                Ligar a carga
              </button>
            )
          ) : (
            <button
              type="button"
              className="lw__btn lw__btn--primary"
              onClick={rearm}
              disabled={hot}
            >
              {hot ? 'Bimetal quente: espere esfriar' : 'Religar o disjuntor'}
            </button>
          )}
        </div>
        <div className="lw__output disjuntor3d__saida">
          <div className="disjuntor3d__valores">
            <div>
              <span className="lw__value-label">Corrente</span>
              <span className="lw__value">{sim.on && (sim.running || sim.t > 0) ? k1 : '0 A'}</span>
            </div>
            <div>
              <span className="lw__value-label">Bimetal</span>
              <span className="lw__value">{n(Math.min(1, sim.heat) * 100)} %</span>
            </div>
            <div>
              <span className="lw__value-label">Tempo</span>
              <span className="lw__value">
                {sim.trip === 'magnetico' ? '< 0,01 s' : timeText(sim.t)}
              </span>
            </div>
          </div>
          <div
            className="disjuntor3d__barra"
            role="img"
            aria-label={`Bimetal a ${n(Math.min(1, sim.heat) * 100)} % do ponto de disparo`}
          >
            <span style={{ width: `${Math.min(1, sim.heat) * 100}%` }} />
          </div>
          <p className="lw__note" aria-live="polite">
            {status}
            {sim.running && speed > 1.5 ? ` (tempo acelerado ${n(speed)} vezes)` : ''}
          </p>
        </div>
      </div>
    </section>
  );
}
