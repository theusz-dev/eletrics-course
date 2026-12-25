/* Lesson 25.6: energy back from one stop, bicycle or car, and the full battery. */
import { useState } from 'react';
import { Choice, Frame, Range, Status, Values } from './Frame';
import { fmt } from './fmt';
import { brake } from './regen';

type Vehicle = 'bike' | 'carro';

const VEHICLES: Record<Vehicle, { kg: number; volts: number; amps: number; label: string }> = {
  bike: {
    kg: 110,
    volts: 36,
    amps: 20,
    label: 'Bicicleta com motor no cubo (110 kg com a pessoa)',
  },
  carro: { kg: 1800, volts: 400, amps: 200, label: 'Carro elétrico (1.800 kg)' },
};

export default function FreioRegenerativo() {
  const [vehicle, setVehicle] = useState<Vehicle>('bike');
  const [kmh, setKmh] = useState(25);
  const [seconds, setSeconds] = useState(5);
  const [full, setFull] = useState(70);
  const v = VEHICLES[vehicle];
  // Near the top the BMS lowers the charge current it accepts; at 100 % it accepts none.
  const accept = full >= 100 ? 0 : full > 90 ? v.amps * ((100 - full) / 10) : v.amps;
  const stop = brake({ kg: v.kg, kmh, seconds, volts: v.volts, maxAmps: accept });

  return (
    <Frame
      title="Quanto o freio devolve"
      lead="Uma frenagem até parar. O motor vira gerador e carrega a bateria; o que ele não consegue frear fica para o freio de atrito."
    >
      <Choice
        legend="Veículo"
        name="veiculo"
        value={vehicle}
        options={[
          ['bike', VEHICLES.bike.label],
          ['carro', VEHICLES.carro.label],
        ]}
        onChange={(x) => {
          setVehicle(x);
          setKmh(x === 'bike' ? 25 : 60);
          setSeconds(x === 'bike' ? 5 : 8);
        }}
      />
      <div className="lw__controls lw__controls--cols">
        <Range
          label="Velocidade"
          value={kmh}
          text={fmt(kmh, 'km/h')}
          min={10}
          max={vehicle === 'bike' ? 35 : 120}
          step={5}
          onChange={setKmh}
        />
        <Range
          label="Tempo da frenagem"
          value={seconds}
          text={fmt(seconds, 's')}
          min={2}
          max={15}
          onChange={setSeconds}
        />
        <Range
          label="Carga da bateria"
          value={full}
          text={`${full} %`}
          min={50}
          max={100}
          step={5}
          onChange={setFull}
        />
      </div>
      <div className="lw__output" aria-live="polite">
        <Values
          items={[
            ['Energia do movimento', fmt(stop.kinetic / 3600, 'Wh', 1)],
            ['Volta para a bateria', fmt(stop.recoveredWh, 'Wh', 2)],
            ['Corrente de recarga no início', fmt(stop.amps, 'A', 0)],
            ['Frenagem feita pelo motor', fmt(stop.motorShare * 100, '%')],
          ]}
        />
        {stop.motorShare === 0 ? (
          <Status tone="danger">
            Bateria cheia: o BMS não aceita carga, o motor não freia nada e todo o trabalho fica com
            o freio de atrito. É por isso que o freio comum nunca sai do veículo.
          </Status>
        ) : stop.motorShare < 1 ? (
          <Status tone="warn">
            A bateria aceita só parte da corrente: o motor freia {fmt(stop.motorShare * 100, '%')} e
            o resto vai para o freio de atrito.
          </Status>
        ) : (
          <Status tone="ok">
            O motor dá conta de toda a frenagem e devolve cerca de 65 % da energia do movimento.
          </Status>
        )}
      </div>
    </Frame>
  );
}
