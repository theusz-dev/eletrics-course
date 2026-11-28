/*
 * Lesson 17.2: plan the staircase lighting. The student picks the number of
 * control points, the sensor and the distances, and reads the switches to
 * buy, the conductors in each stretch of conduit and the wire per role.
 * Model in ./planejador-escada.ts.
 */
import { useId, useMemo, useState } from 'react';
import Faixa from './Faixa';
import { busiest, plan } from './planejador-escada';
import '../m00/widget.css';
import './m17.css';

const m = (v: number) => `${v} m`;

export default function PlanejadorEscada() {
  const id = useId();
  const [points, setPoints] = useState(2);
  const [sensor, setSensor] = useState(true);
  const [boardToFirst, setBoardToFirst] = useState(8);
  const [between, setBetween] = useState(5);
  const [lastToLamp, setLastToLamp] = useState(2);
  const [sensorToLamp, setSensorToLamp] = useState(3);
  const bill = useMemo(
    () => plan({ points, sensor, boardToFirst, between, lastToLamp, sensorToLamp }),
    [points, sensor, boardToFirst, between, lastToLamp, sensorToLamp],
  );

  return (
    <section className="lw planejador" aria-labelledby={`${id}-titulo`}>
      <header className="lw__head">
        <p className="lw__kicker">Projeto</p>
        <h3 id={`${id}-titulo`} className="lw__title">
          Lista de material da escada
        </h3>
        <p className="lw__lead">
          Escolha quantos pontos de comando a escada tem, se vai ter sensor de presença e as
          distâncias. A lista supõe um eletroduto que passa por todas as caixas, na ordem.
        </p>
      </header>
      <div className="lw__body m17-duas">
        <div className="lw__controls">
          <Faixa
            label="Pontos de comando (interruptores)"
            value={points}
            shown={String(points)}
            min={2}
            max={5}
            step={1}
            onChange={setPoints}
          />
          <label className="lw__check">
            <input type="checkbox" checked={sensor} onChange={(e) => setSensor(e.target.checked)} />
            Sensor de presença no patamar
          </label>
          <Faixa
            label="Quadro até o 1º interruptor"
            value={boardToFirst}
            shown={m(boardToFirst)}
            spoken={`${boardToFirst} metros`}
            min={2}
            max={30}
            step={1}
            onChange={setBoardToFirst}
          />
          <Faixa
            label="Entre dois interruptores"
            value={between}
            shown={m(between)}
            spoken={`${between} metros`}
            min={2}
            max={15}
            step={1}
            onChange={setBetween}
          />
          <Faixa
            label="Último interruptor até a lâmpada"
            value={lastToLamp}
            shown={m(lastToLamp)}
            spoken={`${lastToLamp} metros`}
            min={1}
            max={10}
            step={1}
            onChange={setLastToLamp}
          />
          {sensor && (
            <Faixa
              label="Lâmpada até o sensor"
              value={sensorToLamp}
              shown={m(sensorToLamp)}
              spoken={`${sensorToLamp} metros`}
              min={1}
              max={10}
              step={1}
              onChange={setSensorToLamp}
            />
          )}
        </div>
        <div className="lw__output" aria-live="polite">
          <p className="lw__value-label">Peças</p>
          <ul className="planejador__pecas">
            <li>
              <strong>2</strong> interruptores paralelos (three-way), um em cada ponta
            </li>
            {bill.intermediate > 0 && (
              <li>
                <strong>{bill.intermediate}</strong>{' '}
                {bill.intermediate === 1
                  ? 'interruptor intermediário'
                  : 'interruptores intermediários'}{' '}
                (four-way), no meio
              </li>
            )}
            {bill.sensor > 0 && (
              <li>
                <strong>1</strong> sensor de presença de 3 fios (fase, neutro e carga)
              </li>
            )}
          </ul>
          <p className="lw__value-label">Fios em cada trecho</p>
          <div className="planejador__tabela">
            <table>
              <thead>
                <tr>
                  <th scope="col">Trecho</th>
                  <th scope="col">Distância</th>
                  <th scope="col">Condutores</th>
                </tr>
              </thead>
              <tbody>
                {bill.stretches.map((s) => (
                  <tr key={`${s.from}-${s.to}`}>
                    <td>
                      {s.from} → {s.to}
                    </td>
                    <td className="num">{m(s.meters)}</td>
                    <td>{s.conductors.join(', ')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="lw__value-label">Fio a comprar (com 15 % de sobra)</p>
          <ul className="planejador__fios">
            {bill.wire.map((w) => (
              <li key={w.role}>
                <span
                  className={`planejador__cor planejador__cor--${w.role.split(' ')[0]}`}
                  aria-hidden="true"
                />
                {w.role}: <strong className="num">{m(w.meters)}</strong>
              </li>
            ))}
          </ul>
          <p className="lw__note">
            O trecho mais cheio tem {busiest(bill)} condutores: o eletroduto precisa comportá-los
            com folga. Fio de 1,5 mm² é o mínimo para iluminação.
          </p>
        </div>
      </div>
    </section>
  );
}
