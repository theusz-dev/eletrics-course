/* Lesson 26.5: wheel speed under on/off, P, PI and PID control, with a ramp at 2 s. */
import { useState } from 'react';
import { Frame, Range, Status, Values, fmt } from './Frame';
import { WHEEL, wheelRun, wheelStats, type PidGains } from './modelos';

const W = 600;
const H = 240;
const PAD = { l: 44, r: 12, t: 12, b: 30 };
const MAX = 90;

const x = (t: number) => PAD.l + (t / WHEEL.duration) * (W - PAD.l - PAD.r);
const y = (v: number) => PAD.t + (1 - Math.max(0, Math.min(MAX, v)) / MAX) * (H - PAD.t - PAD.b);

function path(t: number[], v: number[]) {
  return t.map((ti, i) => `${i ? 'L' : 'M'}${x(ti).toFixed(1)} ${y(v[i]!).toFixed(1)}`).join('');
}

const fmtGain = (v: number, d: number) =>
  v.toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });

export default function WheelPid() {
  const [onOff, setOnOff] = useState(false);
  const [gains, setGains] = useState<PidGains>({ kp: 2, ki: 0, kd: 0 });
  const run = wheelRun(gains, onOff);
  const s = wheelStats(run);
  const set = (k: keyof PidGains) => (v: number) => setGains({ ...gains, [k]: v });

  return (
    <Frame
      title="Controle de velocidade de uma roda"
      lead={
        <>
          O programa quer a roda a {fmt(WHEEL.setpoint, 'rpm')}. Ele mede a velocidade contando
          pulsos do encoder a cada {fmt(WHEEL.loop * 1000, 'ms')}. Aos {fmt(WHEEL.rampAt, 's')}, o
          robô começa a subir uma rampa.
        </>
      }
    >
      <svg
        className="robo__grafico"
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`Gráfico da velocidade da roda ao longo de 4 segundos. No fim, na rampa, a roda está a ${Math.round(
          WHEEL.setpoint - s.finalError,
        )} rpm.`}
      >
        {[0, 30, 60, 90].map((v) => (
          <g key={v}>
            <line className="robo__grade" x1={PAD.l} x2={W - PAD.r} y1={y(v)} y2={y(v)} />
            <text className="robo__tick" x={PAD.l - 6} y={y(v) + 4} textAnchor="end">
              {v}
            </text>
          </g>
        ))}
        {[0, 1, 2, 3, 4].map((t) => (
          <text key={t} className="robo__tick" x={x(t)} y={H - 10} textAnchor="middle">
            {t} s
          </text>
        ))}
        <line
          className="robo__alvo"
          x1={PAD.l}
          x2={W - PAD.r}
          y1={y(WHEEL.setpoint)}
          y2={y(WHEEL.setpoint)}
        />
        <line
          className="robo__grade"
          x1={x(WHEEL.rampAt)}
          x2={x(WHEEL.rampAt)}
          y1={PAD.t}
          y2={H - PAD.b}
          strokeDasharray="4 4"
        />
        <text className="robo__tick" x={x(WHEEL.rampAt) + 4} y={PAD.t + 12}>
          rampa
        </text>
        <path className="robo__medida" d={path(run.t, run.measured)} />
        <path className="robo__curva" d={path(run.t, run.speed)} />
      </svg>
      <p className="lw__note">
        Laranja: velocidade real da roda. Cinza: o que o encoder mede, em degraus. Tracejado: a
        velocidade desejada.
      </p>
      <label className="lw__check">
        <input type="checkbox" checked={onOff} onChange={(e) => setOnOff(e.target.checked)} />
        Controle liga-desliga (sem PID)
      </label>
      {!onOff && (
        <div className="lw__controls lw__controls--cols">
          <Range
            label="Kp (proporcional)"
            value={gains.kp}
            text={fmtGain(gains.kp, 1)}
            min={0}
            max={6}
            step={0.5}
            onChange={set('kp')}
          />
          <Range
            label="Ki (integral)"
            value={gains.ki}
            text={fmtGain(gains.ki, 0)}
            min={0}
            max={40}
            step={5}
            onChange={set('ki')}
          />
          <Range
            label="Kd (derivativo)"
            value={gains.kd}
            text={fmtGain(gains.kd, 2)}
            min={0}
            max={0.3}
            step={0.05}
            onChange={set('kd')}
          />
        </div>
      )}
      <div className="lw__output" aria-live="polite">
        <Values
          items={[
            ['Antes da rampa', fmt(s.flat, 'rpm')],
            ['Na rampa, no fim', fmt(WHEEL.setpoint - s.finalError, 'rpm')],
            ['Passou do alvo', fmt(s.overshoot, 'rpm', 1)],
            ['Balanço no fim', fmt(s.swing, 'rpm', 1)],
          ]}
        />
        {onOff ? (
          <Status tone="warn">
            O motor só liga e desliga: a roda fica sempre balançando em volta do alvo.
          </Status>
        ) : Math.abs(s.finalError) > 3 ? (
          <Status tone="warn">
            Sobra um erro parado: sem o integral, o proporcional precisa do erro para empurrar.
          </Status>
        ) : s.overshoot > 3 || s.swing > 3 ? (
          <Status tone="warn">A roda chega, mas passa do alvo ou treme.</Status>
        ) : (
          <Status tone="ok">A roda chega aos 60 rpm e se recupera da rampa sem balançar.</Status>
        )}
      </div>
    </Frame>
  );
}
