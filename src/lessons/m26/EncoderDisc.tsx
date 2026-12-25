/* Lesson 26.3: a slotted disc with two optical sensors, the A and B signals and the count. */
import { useEffect, useState } from 'react';
import { Frame, Range, Status, Values, fmt } from './Frame';
import { ENCODER, encoderDistance, quadrature, quadratureStep } from './modelos';

/** Seconds of A/B history in the chart. */
const WINDOW = 0.6;

interface EncState {
  turns: number;
  count: number;
  /** Count with only channel A (rising edges, no direction). */
  single: number;
  history: { t: number; a: boolean; b: boolean }[];
  t: number;
}

const START: EncState = { turns: 0, count: 0, single: 0, history: [], t: 0 };

function advance(s: EncState, rpm: number, dt: number): EncState {
  let { turns, count, single, t } = s;
  const history = s.history.filter((h) => h.t > t - WINDOW);
  const steps = Math.max(1, Math.ceil(dt / 0.0005));
  let prev = quadrature(turns);
  for (let i = 0; i < steps; i++) {
    turns += ((rpm / 60) * dt) / steps;
    t += dt / steps;
    const next = quadrature(turns);
    count += quadratureStep(prev, next);
    if (next.a && !prev.a) single++;
    prev = next;
    history.push({ t, ...next });
  }
  return { turns, count, single, history, t };
}

function Disc({ turns, a, b }: { turns: number; a: boolean; b: boolean }) {
  const slots = ENCODER.slots;
  const deg = turns * 360;
  return (
    <svg
      viewBox="-110 -110 220 220"
      className="robo__disco"
      role="img"
      aria-label="Disco do encoder com as duas fendas de leitura A e B"
    >
      <g transform={`rotate(${deg})`}>
        <circle r={100} fill="#2b2b2b" />
        {Array.from({ length: slots }, (_, i) => {
          const a0 = (i / slots) * 2 * Math.PI;
          const a1 = ((i + 0.5) / slots) * 2 * Math.PI;
          const p = (r: number, ang: number) =>
            `${(r * Math.cos(ang)).toFixed(1)} ${(r * Math.sin(ang)).toFixed(1)}`;
          return (
            <path
              key={i}
              d={`M${p(70, a0)}L${p(96, a0)}A96 96 0 0 1 ${p(96, a1)}L${p(70, a1)}A70 70 0 0 0 ${p(70, a0)}Z`}
              fill="#f3f1ec"
            />
          );
        })}
        <circle r={14} fill="#888" />
        <circle r={4} fill="#222" />
      </g>
      {/* The two sensors sit over the slot ring, a quarter of a slot apart. */}
      {[
        { label: 'A', ang: -90, on: a },
        { label: 'B', ang: -90 + 360 / slots / 4 + 360 / slots, on: b },
      ].map((s) => {
        const r = (s.ang * Math.PI) / 180;
        const x = 83 * Math.cos(r);
        const y = 83 * Math.sin(r);
        return (
          <g key={s.label}>
            <rect
              x={x - 9}
              y={y - 9}
              width={18}
              height={18}
              rx={3}
              fill={s.on ? '#ff3b30' : '#1f3d8a'}
              stroke="#fff"
            />
            <text x={x} y={y + 4} textAnchor="middle" fontSize={11} fill="#fff" fontWeight={700}>
              {s.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function Waves({ history, now }: { history: EncState['history']; now: number }) {
  const W = 600;
  const H = 120;
  const x = (t: number) => 30 + ((t - (now - WINDOW)) / WINDOW) * (W - 40);
  const line = (key: 'a' | 'b', base: number) =>
    history
      .map((h, i) => {
        const y = base - (h[key] ? 30 : 0);
        return `${i ? 'L' : 'M'}${x(h.t).toFixed(1)} ${y}`;
      })
      .join('');
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="robo__grafico"
      role="img"
      aria-label="Sinais dos canais A e B"
    >
      <text className="robo__tick" x={4} y={45}>
        A
      </text>
      <text className="robo__tick" x={4} y={100}>
        B
      </text>
      {history.length > 1 && (
        <>
          <path className="robo__curva" d={line('a', 50)} />
          <path className="robo__curva robo__curva--b" d={line('b', 105)} />
        </>
      )}
    </svg>
  );
}

export default function EncoderDisc() {
  const [rpm, setRpm] = useState(30);
  const [running, setRunning] = useState(false);
  const [state, setState] = useState<EncState>(START);

  useEffect(() => {
    if (!running) return;
    let frame = 0;
    let last = performance.now();
    const loop = (now: number) => {
      // Shown at a tenth of real time, so the pulses can be followed by eye.
      const dt = Math.min(0.05, (now - last) / 1000) / 10;
      last = now;
      setState((s) => advance(s, rpm, dt));
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [running, rpm]);

  const { a, b } = quadrature(state.turns);
  const distance = encoderDistance(state.count);

  return (
    <Frame
      title="O encoder da roda"
      lead={
        <>
          Disco de {ENCODER.slots} fendas no eixo de uma roda de {fmt(ENCODER.wheel * 1000, 'mm')},
          com dois sensores ópticos, A e B. A animação roda a um décimo da velocidade real.
        </>
      }
    >
      <div className="robo__encoder">
        <Disc turns={state.turns} a={a} b={b} />
        <Waves history={state.history} now={Math.max(WINDOW, state.t)} />
      </div>
      <div className="robo__buttons">
        <button
          type="button"
          className="lw__btn lw__btn--primary"
          onClick={() => setRunning(!running)}
        >
          {running ? 'Pausar' : 'Girar'}
        </button>
        <button
          type="button"
          className="lw__btn"
          onClick={() => {
            setRunning(false);
            setState(START);
          }}
        >
          Zerar
        </button>
      </div>
      <div className="lw__controls">
        <Range
          label="Rotação da roda (negativo: para trás)"
          value={rpm}
          text={fmt(rpm, 'rpm')}
          min={-60}
          max={60}
          step={10}
          onChange={setRpm}
        />
      </div>
      <div className="lw__output" aria-live="polite">
        <Values
          items={[
            ['Contagem A e B (×4)', String(state.count)],
            ['Pulsos só do canal A', String(state.single)],
            ['Distância pela contagem', fmt(distance * 100, 'cm', 1)],
          ]}
        />
        <Status tone={rpm < 0 && state.single > 0 ? 'warn' : 'ok'}>
          {rpm < 0 && state.single > 0
            ? 'Para trás, o canal A sozinho continua somando pulsos: só os dois canais juntos sabem o sentido.'
            : `${4 * ENCODER.slots} contagens por volta com os dois canais: uma a cada ${fmt(360 / (4 * ENCODER.slots), '°', 1)}.`}
        </Status>
      </div>
    </Frame>
  );
}
