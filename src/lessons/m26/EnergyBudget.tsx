/* Lesson 26.1: how long the robot runs on each battery, and whether the battery can start it. */
import { useState } from 'react';
import { Frame, Range, Status, Values, fmt } from './Frame';
import { BATTERIES, USABLE, energyBudget } from './modelos';

export default function EnergyBudget() {
  const [battery, setBattery] = useState(BATTERIES[0]!.id);
  const [motor, setMotor] = useState(0.25);
  const [servo, setServo] = useState(false);
  const b = BATTERIES.find((x) => x.id === battery)!;
  const loads = { motor, board: 0.05, sensors: 0.1, extras: servo ? 0.3 : 0 };
  const r = energyBudget(b, loads);
  const hours = Math.floor(r.minutes / 60);
  const minutes = Math.round(r.minutes - hours * 60);

  return (
    <Frame
      title="Quanto tempo o robô anda"
      lead={
        <>
          Placa com microcontrolador (50 mA), cinco sensores de linha (100 mA) e dois motores com
          redução. Considera {fmt(USABLE * 100, '%')} da capacidade do rótulo.
        </>
      }
    >
      <fieldset className="lw__group">
        <legend className="lw__legend">Bateria</legend>
        <div className="lw__choices lw__choices--stack">
          {BATTERIES.map((x) => (
            <label key={x.id} className="lw__choice">
              <input
                type="radio"
                name="robo-bateria"
                checked={battery === x.id}
                onChange={() => setBattery(x.id)}
              />
              {x.label} ({fmt(x.voltage, 'V', 1)}, {fmt(x.capacity, 'mAh')})
            </label>
          ))}
        </div>
      </fieldset>
      <div className="lw__controls lw__controls--cols">
        <Range
          label="Corrente média de cada motor"
          value={motor}
          text={fmt(motor * 1000, 'mA')}
          min={0.1}
          max={0.6}
          step={0.05}
          onChange={setMotor}
        />
        <label className="lw__check">
          <input type="checkbox" checked={servo} onChange={(e) => setServo(e.target.checked)} />
          Garra com servo (300 mA em média)
        </label>
      </div>
      <div className="lw__output" aria-live="polite">
        <Values
          items={[
            ['Corrente total', fmt(r.total * 1000, 'mA')],
            ['Autonomia', hours > 0 ? `${hours} h ${minutes} min` : fmt(r.minutes, 'min')],
            ['Pico na partida', fmt(r.peak, 'A', 1)],
          ]}
        />
        {r.tooWeak ? (
          <Status tone="danger">
            Na partida, os dois motores puxam cerca de quatro vezes a corrente de quando giram. Esta
            bateria não entrega {fmt(r.peak, 'A', 1)}: a tensão despenca e o microcontrolador
            reinicia.
          </Status>
        ) : (
          <Status tone="ok">A bateria aguenta o pico da partida dos motores.</Status>
        )}
      </div>
    </Frame>
  );
}
