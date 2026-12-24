/*
 * Lesson 7.7 (lighting): a presence sensor (PIR) on the ceiling of a
 * hallway with a lamp. A person walks through, or comes in and stands
 * still; the TIME and LUX knobs and the light of the day decide what the
 * lamp does. The rules are in ./sensor-presenca.ts (unit-tested); this file
 * only runs the clock and draws.
 */
import { useEffect, useId, useMemo, useState } from 'react';
import { formatNumber } from '../m00/formato';
import Viewer from '../../three/core/Viewer';
import {
  AMBIENTS,
  isOn,
  LUX_LIMITS,
  OFF,
  onMotion,
  remaining,
  tick,
  TIMES,
  WALK_S,
  type Lamp,
  type MotionOutcome,
} from './sensor-presenca';
import '../m00/widget.css';
import './sensor-presenca.css';

/** Real milliseconds between clock ticks, the most one tick may count, and the longest simulated sub-step (s). */
const TICK_MS = 100;
const MAX_TICK_MS = 1000;
const SUB_STEP = 0.1;
/** Timeline window (simulated s). */
const WINDOW = 120;
const SPEEDS = [1, 5, 20];

/* The walk along the hallway, from the door to the far end. */
const X_IN = 40;
const X_OUT = 336;
/** Under the sensor. */
const X_STOP = 200;

type Mode = 'fora' | 'andando' | 'parado';

interface Walk {
  from: number;
  to: number;
  start: number;
  duration: number;
  /** Mode when the walk ends. */
  then: 'fora' | 'parado';
}

interface State {
  t: number;
  mode: Mode;
  x: number;
  walk: Walk | null;
  lamp: Lamp;
  /** Last movement outcome, to explain what happened. */
  outcome: MotionOutcome | null;
  /** Light on intervals for the timeline (end null = still on). */
  segments: [number, number | null][];
  /** Moments with movement seen by the sensor (thinned out). */
  motions: number[];
  /** A wave of the hand is under way until this time. */
  wavingUntil: number;
}

const INITIAL: State = {
  t: 0,
  mode: 'fora',
  x: X_IN,
  walk: null,
  lamp: OFF,
  outcome: null,
  segments: [],
  motions: [],
  wavingUntil: -1,
};

interface Inputs {
  time: number;
  luxLimit: number;
  ambientLux: number;
}

/** The sensor sees movement at the current time of `s`. */
function sense(s: State, inputs: Inputs): State {
  const wasOn = isOn(s.lamp, s.t);
  const { lamp, outcome } = onMotion(s.lamp, s.t, inputs.ambientLux, {
    time: inputs.time,
    luxLimit: inputs.luxLimit,
  });
  let segments = s.segments;
  if (!wasOn && lamp.on) segments = [...segments, [s.t, null]];
  const last = s.motions[s.motions.length - 1];
  const motions = last === undefined || s.t - last >= 0.5 ? [...s.motions, s.t] : s.motions;
  // A walk is one movement: it keeps the message of how it started.
  const sameMovement = last !== undefined && s.t - last <= 1;
  const shown = outcome === 'renovou' && sameMovement && s.outcome ? s.outcome : outcome;
  return { ...s, lamp, outcome: shown, segments, motions };
}

/** Advances the simulated clock by dt seconds. */
function advance(state: State, dt: number, inputs: Inputs): State {
  let s = state;
  let left = dt;
  while (left > 1e-9) {
    const h = Math.min(SUB_STEP, left);
    left -= h;
    s = { ...s, t: s.t + h };
    const walk = s.walk;
    if (walk) {
      const k = Math.min(1, (s.t - walk.start) / walk.duration);
      s = sense({ ...s, x: walk.from + (walk.to - walk.from) * k }, inputs);
      if (k >= 1) s = { ...s, mode: walk.then, walk: null };
    }
    const lamp = tick(s.lamp, s.t);
    if (lamp !== s.lamp) {
      const segments = s.segments.map((seg): [number, number | null] =>
        seg[1] === null ? [seg[0], s.lamp.offAt] : seg,
      );
      s = { ...s, lamp, segments, outcome: null };
    }
  }
  const from = s.t - WINDOW;
  return {
    ...s,
    segments: s.segments.filter((seg) => seg[1] === null || seg[1] > from),
    motions: s.motions.filter((m) => m > from),
  };
}

const seconds = (v: number) =>
  v >= 60 && v % 60 === 0 ? `${v / 60} min` : `${formatNumber(v, 0)} s`;

function clock(t: number): string {
  const m = Math.floor(t / 60);
  const sec = Math.floor(t % 60);
  return `${m}:${String(sec).padStart(2, '0')}`;
}

const OUTCOME_TEXT: Record<MotionOutcome, string> = {
  acendeu: 'O sensor viu movimento no escuro e acendeu a luz.',
  renovou: 'Movimento de novo: o sensor recomeçou a contagem do tempo.',
  'claro-demais':
    'O sensor viu movimento, mas o ambiente está mais claro que o ajuste LUX: a luz não acende.',
};

export default function SensorPresenca({ poster }: { poster?: string }) {
  const id = useId();
  const [time, setTime] = useState(30);
  const [luxId, setLuxId] = useState('meio');
  const [ambientId, setAmbientId] = useState('noite');
  const [speed, setSpeed] = useState(5);
  const [state, setState] = useState<State>(INITIAL);

  const luxLimit = LUX_LIMITS.find((l) => l.id === luxId)!.limit;
  const ambient = AMBIENTS.find((a) => a.id === ambientId)!;
  const ambientLux = ambient.lux;
  const inputs: Inputs = { time, luxLimit, ambientLux };

  useEffect(() => {
    const now: Inputs = { time, luxLimit, ambientLux };
    let last = performance.now();
    const timer = window.setInterval(() => {
      // Time that really passed, so the clock keeps its pace on a slow device
      // (but does not jump when the page comes back from the background).
      const time = performance.now();
      const elapsed = Math.min(time - last, MAX_TICK_MS) / 1000;
      last = time;
      setState((s) => advance(s, elapsed * speed, now));
    }, TICK_MS);
    return () => window.clearInterval(timer);
  }, [speed, time, luxLimit, ambientLux]);

  const on = isOn(state.lamp, state.t);
  const left = remaining(state.lamp, state.t);

  function walk(from: number, to: number, duration: number, then: Walk['then']) {
    setState((s) =>
      sense(
        { ...s, mode: 'andando', x: from, walk: { from, to, start: s.t, duration, then } },
        inputs,
      ),
    );
  }

  function wave() {
    setState((s) => ({ ...sense(s, inputs), wavingUntil: s.t + 1.5 }));
  }

  const busy = state.mode === 'andando';
  const waving = state.t < state.wavingUntil;
  const place = (state.x - X_IN) / (X_OUT - X_IN);
  const night = ambient.lux < 10;
  const dusk = !night && ambient.lux < 100;

  const sceneText = `Corredor ${
    night ? 'à noite' : dusk ? 'no fim de tarde' : 'de dia'
  }, ${ambient.lux} lx. ${
    state.mode === 'fora'
      ? 'Ninguém no corredor.'
      : state.mode === 'parado'
        ? 'Uma pessoa parada embaixo do sensor.'
        : 'Uma pessoa andando pelo corredor.'
  } Luz ${on ? 'acesa' : 'apagada'}.`;

  // The clock ticks ten times a second: the 3D scene only redraws when something in it changes.
  const { mode } = state;
  const scene = useMemo(
    () => (
      <Viewer
        part="presence-hallway"
        props={{
          x: place,
          mode: mode,
          waving,
          lit: on,
          sky: ambientId,
          seeing: mode === 'andando' || waving,
        }}
        height={340}
        label="Corredor com sensor de presença"
        description={sceneText}
        poster={poster}
      />
    ),
    [place, mode, waving, on, ambientId, sceneText, poster],
  );

  // Timeline (viewBox 0 0 360 70).
  const tx = (t: number) => 10 + ((t - (state.t - WINDOW)) / WINDOW) * 340;

  return (
    <section
      className="lw sensor-presenca"
      aria-labelledby={`${id}-titulo`}
      data-lamp={on ? 'on' : 'off'}
    >
      <header className="lw__head">
        <p className="lw__kicker">Explore</p>
        <h3 id={`${id}-titulo`} className="lw__title">
          O sensor de presença no corredor
        </h3>
        <p className="lw__lead">
          Faça alguém atravessar o corredor, ou entrar e ficar parado. Depois mude o tempo (TIME), o
          ajuste de luz (LUX) e a hora do dia.
        </p>
      </header>

      <div className="lw__body">
        {scene}

        <div className="lw__controls lw__controls--cols">
          <label className="lw__field">
            <span>TIME (tempo aceso)</span>
            <select value={time} onChange={(e) => setTime(Number(e.target.value))}>
              {TIMES.map((v) => (
                <option key={v} value={v}>
                  {seconds(v)}
                </option>
              ))}
            </select>
          </label>
          <label className="lw__field">
            <span>LUX (só acende abaixo de)</span>
            <select
              value={luxId}
              onChange={(e) => {
                setLuxId(e.target.value);
                setState((st) => ({ ...st, outcome: null }));
              }}
            >
              {LUX_LIMITS.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.label}
                </option>
              ))}
            </select>
          </label>
          <label className="lw__field">
            <span>Luz do ambiente</span>
            <select
              value={ambientId}
              onChange={(e) => {
                setAmbientId(e.target.value);
                setState((st) => ({ ...st, outcome: null }));
              }}
            >
              {AMBIENTS.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.label}
                </option>
              ))}
            </select>
          </label>
          <label className="lw__field">
            <span>Velocidade do relógio</span>
            <select value={speed} onChange={(e) => setSpeed(Number(e.target.value))}>
              {SPEEDS.map((v) => (
                <option key={v} value={v}>
                  {v === 1 ? 'Tempo real' : `${v} vezes mais rápido`}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="sensor-presenca__actions">
          {state.mode === 'parado' ? (
            <>
              <button type="button" className="lw__btn lw__btn--primary" onClick={wave}>
                Acenar com a mão
              </button>
              <button
                type="button"
                className="lw__btn"
                onClick={() => walk(state.x, X_OUT, WALK_S / 2, 'fora')}
              >
                Sair do corredor
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="lw__btn lw__btn--primary"
                disabled={busy}
                onClick={() => walk(X_IN, X_OUT, WALK_S, 'fora')}
              >
                Atravessar o corredor
              </button>
              <button
                type="button"
                className="lw__btn"
                disabled={busy}
                onClick={() => walk(X_IN, X_STOP, WALK_S / 2, 'parado')}
              >
                Entrar e ficar parado
              </button>
            </>
          )}
        </div>

        <div className="lw__output">
          <div className="sensor-presenca__readout">
            <div>
              <p className="lw__value-label">Relógio</p>
              <p className="lw__value num">{clock(state.t)}</p>
            </div>
            <div>
              <p className="lw__value-label">Apaga em</p>
              <p className="lw__value num" data-remaining>
                {on ? `${formatNumber(Math.ceil(left), 0)} s` : '–'}
              </p>
            </div>
          </div>
          <p className={`lw__status ${on ? 'lw__status--ok' : ''}`} aria-live="polite" data-status>
            <span className="lw__status-dot" aria-hidden="true" />
            <span>
              <strong>{on ? 'Luz acesa.' : 'Luz apagada.'}</strong>{' '}
              {state.outcome && (on || state.outcome === 'claro-demais')
                ? OUTCOME_TEXT[state.outcome]
                : ''}
            </span>
          </p>
          {state.mode === 'parado' && on && (
            <p className="lw__note">
              A pessoa está parada: o sensor não vê movimento, e a contagem continua.
            </p>
          )}
        </div>

        <figure className="sensor-presenca__timeline">
          <svg
            viewBox="0 0 360 74"
            role="img"
            aria-label="Linha do tempo dos últimos dois minutos: as barras mostram quando a luz ficou acesa e os traços, quando o sensor viu movimento."
          >
            <text x={10} y={14} className="sensor-presenca__tick sensor-presenca__tick--start">
              luz
            </text>
            <line x1={10} x2={350} y1={30} y2={30} className="sensor-presenca__axis" />
            {state.segments.map(([a, b]) => {
              const x1 = Math.max(10, tx(a));
              const x2 = tx(b ?? state.t);
              return (
                <rect
                  key={a}
                  x={x1}
                  y={20}
                  width={Math.max(0, x2 - x1)}
                  height={20}
                  rx={3}
                  className="sensor-presenca__on"
                />
              );
            })}
            <text x={10} y={54} className="sensor-presenca__tick sensor-presenca__tick--start">
              movimento
            </text>
            {state.motions.map((m) => (
              <line
                key={m}
                x1={tx(m)}
                x2={tx(m)}
                y1={58}
                y2={68}
                className="sensor-presenca__motion"
              />
            ))}
            <text x={350} y={14} className="sensor-presenca__tick sensor-presenca__tick--end">
              agora
            </text>
          </svg>
          <figcaption className="lw__note">
            Os últimos 2 minutos. Repare onde termina cada barra: o tempo conta a partir do último
            movimento.
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
