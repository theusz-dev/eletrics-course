/* Lesson 26.8: a two-joint arm reaching a point, with the torque each servo must hold. */
import { useState } from 'react';
import { Frame, Range, Status, Values, fmt } from './Frame';
import { ARM, SERVOS, forward, holdingTorque, inverseKinematics } from './modelos';

const S = 1500; // px per metre in the drawing
const ORIGIN = { x: 70, y: 250 };

export default function RobotArm() {
  const [tx, setTx] = useState(0.12);
  const [ty, setTy] = useState(0.06);
  const [load, setLoad] = useState(0.05);
  const [servoId, setServoId] = useState(SERVOS[0]!.id);
  const servo = SERVOS.find((s) => s.id === servoId)!;
  const ik = inverseKinematics(tx, ty);
  const pose = ik ?? { shoulder: Math.atan2(ty, tx), elbow: 0 };
  const { elbow, tip } = forward(pose.shoulder, pose.elbow);
  const torque = holdingTorque(pose.shoulder, pose.elbow, load);
  const over = torque.shoulder > servo.torque;
  const current = Math.min(1, torque.shoulder / servo.torque) * servo.stall;
  const px = (p: readonly [number, number]) => [ORIGIN.x + p[0] * S, ORIGIN.y - p[1] * S] as const;
  const e = px(elbow);
  const t = px(tip);
  const g = px([tx, ty]);
  const deg = (r: number) => (r * 180) / Math.PI;

  return (
    <Frame
      title="O braço de dois servos"
      lead={
        <>
          Braço de {fmt(ARM.l1 * 100, 'cm')} + {fmt(ARM.l2 * 100, 'cm')}, um servo no ombro e outro
          no cotovelo. Escolha o ponto e o peso na garra.
        </>
      }
    >
      <svg
        className="robo__braco"
        viewBox="0 0 400 290"
        role="img"
        aria-label={`Braço robótico de duas juntas. ${ik ? `Ombro a ${Math.round(deg(pose.shoulder))} graus e cotovelo a ${Math.round(deg(pose.elbow))} graus.` : 'O ponto está fora do alcance.'}`}
      >
        <line x1={0} x2={400} y1={ORIGIN.y + 14} y2={ORIGIN.y + 14} className="robo__grade" />
        <rect x={ORIGIN.x - 22} y={ORIGIN.y} width={44} height={14} fill="#555" />
        <circle
          cx={ORIGIN.x}
          cy={ORIGIN.y}
          r={ARM.l1 * S + ARM.l2 * S}
          fill="none"
          className="robo__grade"
          strokeDasharray="3 5"
        />
        <line
          x1={ORIGIN.x}
          y1={ORIGIN.y}
          x2={e[0]}
          y2={e[1]}
          stroke="#2f6f4f"
          strokeWidth={14}
          strokeLinecap="round"
        />
        <line
          x1={e[0]}
          y1={e[1]}
          x2={t[0]}
          y2={t[1]}
          stroke="#3f8f65"
          strokeWidth={10}
          strokeLinecap="round"
        />
        <circle cx={ORIGIN.x} cy={ORIGIN.y} r={11} fill="#1f3d8a" />
        <circle cx={e[0]} cy={e[1]} r={9} fill="#1f3d8a" />
        <circle cx={t[0]} cy={t[1]} r={5 + load * 40} fill="#d9480f" />
        <g stroke={ik ? '#2b8a3e' : '#c92a2a'} strokeWidth={2}>
          <line x1={g[0] - 7} y1={g[1]} x2={g[0] + 7} y2={g[1]} />
          <line x1={g[0]} y1={g[1] - 7} x2={g[0]} y2={g[1] + 7} />
        </g>
      </svg>
      <div className="lw__controls lw__controls--cols">
        <Range
          label="Ponto: distância à frente"
          value={tx}
          text={fmt(tx * 100, 'cm')}
          min={0.02}
          max={0.2}
          step={0.01}
          onChange={setTx}
        />
        <Range
          label="Ponto: altura"
          value={ty}
          text={fmt(ty * 100, 'cm')}
          min={-0.04}
          max={0.16}
          step={0.01}
          onChange={setTy}
        />
        <Range
          label="Peso na garra"
          value={load}
          text={fmt(load * 1000, 'g')}
          min={0}
          max={0.15}
          step={0.01}
          onChange={setLoad}
        />
      </div>
      <fieldset className="lw__group">
        <legend className="lw__legend">Servo do ombro</legend>
        <div className="lw__choices lw__choices--stack">
          {SERVOS.map((s) => (
            <label key={s.id} className="lw__choice">
              <input
                type="radio"
                name="robo-servo"
                checked={servoId === s.id}
                onChange={() => setServoId(s.id)}
              />
              {s.label}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="lw__output" aria-live="polite">
        <Values
          items={[
            ['Ângulo do ombro', ik ? fmt(deg(pose.shoulder), '°') : '—'],
            ['Ângulo do cotovelo', ik ? fmt(deg(pose.elbow), '°') : '—'],
            ['Torque no ombro', fmt(torque.shoulder, 'kg·cm', 2)],
            ['Corrente do servo do ombro (estimada)', fmt(current, 'A', 2)],
          ]}
        />
        {!ik ? (
          <Status tone="warn">
            O ponto está fora do alcance: nem com o braço esticado ele chega lá.
          </Status>
        ) : over ? (
          <Status tone="danger">
            O servo do ombro não segura {fmt(torque.shoulder, 'kg·cm', 2)}: o braço cede, o servo
            treme, esquenta e puxa a corrente de travamento.
          </Status>
        ) : (
          <Status tone="ok">
            O servo do ombro segura, com {fmt((1 - torque.shoulder / servo.torque) * 100, '%')} de
            folga.
          </Status>
        )}
      </div>
    </Frame>
  );
}
