/* Lesson 20.8: the car charger competing with the shower and the oven. */
import { useState } from 'react';
import Viewer from '../../three/core/Viewer';
import { LOADS, VOLTS, hours, houseAmps, managed } from './demand';
import { Frame, Status, Values } from './Frame';
import { fmt } from './fmt';

export default function ChargerDemand() {
  const [on, setOn] = useState<string[]>(['base', 'chuveiro']);
  const [wanted, setWanted] = useState(32);
  const [breaker, setBreaker] = useState(50);
  const [manage, setManage] = useState(false);
  const house = houseAmps(on);
  const car = manage ? managed(house, breaker, wanted) : wanted;
  const total = house + car;
  const time = hours(24, car);

  return (
    <Frame
      title="Carro, chuveiro e forno na mesma entrada"
      lead={`Entrada monofásica de ${VOLTS} V. Ligue as cargas e veja se o disjuntor geral aguenta.`}
    >
      <Viewer
        part="ev-wallbox"
        props={{ amps: wanted, charging: car > 0 }}
        height={340}
        label="Modelo 3D de uma estação de recarga"
        description="Estação de recarga de parede com cabo tipo 2 e quadro de proteção."
      />
      <fieldset className="lw__group">
        <legend className="lw__legend">Ligados agora</legend>
        {LOADS.map((l) => (
          <label key={l.id} className="lw__check">
            <input
              type="checkbox"
              checked={on.includes(l.id)}
              onChange={(e) =>
                setOn(e.target.checked ? [...on, l.id] : on.filter((x) => x !== l.id))
              }
            />
            {l.label} ({fmt(l.watts, 'W')})
          </label>
        ))}
      </fieldset>
      <div className="lw__controls lw__controls--cols">
        <label className="lw__field">
          Carregador ajustado em
          <select value={wanted} onChange={(e) => setWanted(Number(e.target.value))}>
            {[8, 16, 24, 32].map((a) => (
              <option key={a} value={a}>
                {a} A
              </option>
            ))}
          </select>
        </label>
        <label className="lw__field">
          Disjuntor geral
          <select value={breaker} onChange={(e) => setBreaker(Number(e.target.value))}>
            {[40, 50, 63].map((a) => (
              <option key={a} value={a}>
                {a} A
              </option>
            ))}
          </select>
        </label>
        <label className="lw__check">
          <input type="checkbox" checked={manage} onChange={(e) => setManage(e.target.checked)} />
          Gerenciamento de carga
        </label>
      </div>
      <div className="lw__output" aria-live="polite">
        <Values
          items={[
            ['Casa', fmt(house, 'A', 1)],
            ['Carro', fmt(car, 'A')],
            ['Total', fmt(total, 'A', 1)],
            ['24 kWh na bateria', car > 0 ? fmt(time, 'h', 1) : 'parado'],
          ]}
        />
        <Status tone={total > breaker ? 'danger' : car < wanted ? 'warn' : 'ok'}>
          {total > breaker
            ? `Passa dos ${breaker} A: o disjuntor geral vai desarmar.`
            : car < wanted
              ? 'O carregador reduziu a corrente para a casa não desarmar.'
              : 'Cabe no disjuntor geral.'}
        </Status>
      </div>
    </Frame>
  );
}
