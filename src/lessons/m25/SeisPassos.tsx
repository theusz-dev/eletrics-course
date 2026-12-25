/* Lesson 25.5: six-step commutation of a brushless hub motor with hall sensors. */
import { useState } from 'react';
import { STEPS, averageTorque, decode, readHall, stepAt, torque } from './bldc';
import { Choice, Frame, Range, Status, Values } from './Frame';
import { fmt } from './fmt';

type Fault = 'ok' | 'b0' | 'c1';

const PHASE = ['A (amarelo)', 'B (verde)', 'C (azul)'];

export default function SeisPassos() {
  const [angle, setAngle] = useState(30);
  const [fault, setFault] = useState<Fault>('ok');
  const real = stepAt(angle);
  const stuck = fault === 'b0' ? 1 : fault === 'c1' ? 2 : null;
  const value = fault === 'c1' ? 1 : 0;
  const hall = readHall(real, stuck, value);
  const believed = decode(hall);
  const drive = believed === null ? (['0', '0', '0'] as const) : STEPS[believed]!.drive;
  const t = torque(real, believed);
  const avg = averageTorque(stuck, value);

  return (
    <Frame
      title="Seis passos por volta elétrica"
      lead="Três sensores Hall leem a posição do ímã. Para cada código, o controlador liga uma fase ao positivo, outra ao negativo e deixa a terceira solta."
    >
      <div className="lw__controls lw__controls--cols">
        <Range
          label="Posição do rotor (ângulo elétrico)"
          value={angle}
          text={`${angle}°`}
          min={0}
          max={355}
          step={5}
          onChange={setAngle}
        />
        <Choice
          legend="Sensores Hall"
          name="hall"
          value={fault}
          options={[
            ['ok', 'Todos bons'],
            ['b0', 'Sensor B preso em 0'],
            ['c1', 'Sensor C preso em 1'],
          ]}
          onChange={setFault}
        />
      </div>
      <div className="mob__phases">
        {drive.map((d, i) => (
          <div
            key={i}
            className={`mob__phase${d === '+' ? ' mob__phase--plus' : d === '−' ? ' mob__phase--minus' : ''}`}
          >
            <p>{PHASE[i]}</p>
            <p className="num">{d === '0' ? 'solta' : d}</p>
          </div>
        ))}
      </div>
      <table className="mob__table">
        <caption className="lw__sr">Tabela de comutação</caption>
        <thead>
          <tr>
            <th scope="col">Passo</th>
            <th scope="col">Hall A B C</th>
            <th scope="col">Fase A</th>
            <th scope="col">Fase B</th>
            <th scope="col">Fase C</th>
          </tr>
        </thead>
        <tbody>
          {STEPS.map((s, i) => (
            <tr key={i} aria-current={i === real ? 'true' : undefined}>
              <td>
                {i * 60}° a {i * 60 + 60}°
              </td>
              <td className="num">{s.hall.join(' ')}</td>
              {s.drive.map((d, k) => (
                <td key={k}>{d === '0' ? '–' : d}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="lw__output" aria-live="polite">
        <Values
          items={[
            ['Código lido', hall.join(' ')],
            ['Torque neste ponto', fmt(Math.max(t, 0) * 100, '%')],
            ['Torque médio na volta', fmt(avg * 100, '%')],
          ]}
        />
        {believed === null ? (
          <Status tone="danger">
            Código {hall.join('')} não existe: o controlador desliga as fases e o motor tranca ou dá
            trancos.
          </Status>
        ) : believed !== real ? (
          <Status tone="warn">
            O controlador acha que o rotor está em {believed * 60}° e liga as fases erradas: o
            torque cai e o motor vibra.
          </Status>
        ) : (
          <Status tone="ok">Fases certas para esta posição: torque máximo.</Status>
        )}
      </div>
    </Frame>
  );
}
