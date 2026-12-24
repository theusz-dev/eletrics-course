/*
 * Lesson 21.2: a simulated MQTT broker and four devices around it, with the
 * living room in 3D beside them. The student sends commands, pulls plugs and
 * changes retain, QoS, session and topic filter, and reads every message that
 * crosses the broker. Logic in casa-mqtt.ts. `<BrokerMqtt client:visible />`.
 */
import { useEffect, useId, useState } from 'react';
import Palco from '../../scenes/Palco';
import {
  APP_FILTERS,
  NAMES,
  TOPICS,
  command,
  createHouse,
  isOnline,
  motion,
  plug,
  setAppFilter,
  setOptions,
  unplug,
  type ClientId,
  type House,
} from './casa-mqtt';
import '../m00/widget.css';
import './broker-mqtt.css';

const IDS: ClientId[] = ['sensor', 'automacao', 'lampada', 'app'];

const ROLE: Record<ClientId, string> = {
  sensor: `publica ${TOPICS.presence}`,
  automacao: 'ouve a presença e manda ligar',
  lampada: `ouve ${TOPICS.command}`,
  app: 'ouve o filtro escolhido',
};

export default function BrokerMqtt() {
  const id = useId();
  const [house, setHouse] = useState<House>(() => createHouse());
  const [detecting, setDetecting] = useState(false);

  useEffect(() => {
    if (!detecting) return;
    const t = window.setTimeout(() => setDetecting(false), 1800);
    return () => window.clearTimeout(t);
  }, [detecting]);

  const step = (next: (h: House) => House) => setHouse(next);
  const last = house.log[0];
  const phone = Object.entries(house.phone);

  return (
    <section
      className="lw mqtt breakout"
      data-lampada={house.lamp ? 'acesa' : 'apagada'}
      aria-labelledby={`${id}-titulo`}
    >
      <header className="lw__head">
        <p className="lw__kicker">Explore</p>
        <h3 id={`${id}-titulo`} className="lw__title">
          A casa conversando por MQTT
        </h3>
        <p className="lw__lead">
          Ninguém fala direto com ninguém: cada aparelho publica num tópico, e o broker entrega a
          quem assinou.
        </p>
      </header>

      <div className="lw__body">
        <Palco
          part="scene-smart-room"
          label="Sala com a lâmpada e o sensor de presença do broker"
          height={320}
          props={{
            lamp: house.lamp ? 1 : 0,
            day: 0.05,
            person: detecting ? 0.4 : -1,
            sensor: true,
            detecting,
            network: true,
          }}
        />

        <div className="mqtt__actions">
          <button
            type="button"
            className="lw__btn lw__btn--primary"
            disabled={!isOnline(house, 'app')}
            onClick={() => step((h) => command(h, h.lamp ? 'OFF' : 'ON'))}
          >
            {house.lamp ? 'Apagar pelo celular' : 'Acender pelo celular'}
          </button>
          <button
            type="button"
            className="lw__btn"
            disabled={!isOnline(house, 'sensor')}
            onClick={() => {
              setDetecting(true);
              step(motion);
            }}
          >
            Passar na frente do sensor
          </button>
          <button type="button" className="lw__btn" onClick={() => setHouse(createHouse())}>
            Recomeçar
          </button>
        </div>

        <ul className="mqtt__clients">
          {IDS.map((c) => {
            const on = isOnline(house, c);
            const active = last && (last.from === c || last.to.includes(c));
            return (
              <li
                key={c}
                className={`mqtt__client${on ? '' : ' is-off'}${active ? ' is-active' : ''}`}
                data-client={c}
              >
                <p className="mqtt__name">{NAMES[c]}</p>
                <p className="lw__note">{ROLE[c]}</p>
                <p className="mqtt__state">{on ? 'conectado' : 'sem energia'}</p>
                <button
                  type="button"
                  className="lw__btn"
                  aria-label={`${on ? 'Tirar da tomada' : 'Ligar de novo'}: ${NAMES[c]}`}
                  onClick={() => step((h) => (on ? unplug(h, c) : plug(h, c)))}
                >
                  {on ? 'Tirar da tomada' : 'Ligar de novo'}
                </button>
              </li>
            );
          })}
        </ul>

        <div className="lw__controls lw__controls--cols">
          <label className="lw__check">
            <input
              type="checkbox"
              checked={house.options.retain}
              onChange={(e) => step((h) => setOptions(h, { retain: e.target.checked }))}
            />
            <span>Guardar o estado (mensagem retida)</span>
          </label>
          <label className="lw__check">
            <input
              type="checkbox"
              checked={house.options.qos === 1}
              onChange={(e) => step((h) => setOptions(h, { qos: e.target.checked ? 1 : 0 }))}
            />
            <span>Comandos com QoS 1</span>
          </label>
          <label className="lw__check">
            <input
              type="checkbox"
              checked={house.options.persistent}
              onChange={(e) => step((h) => setOptions(h, { persistent: e.target.checked }))}
            />
            <span>Lâmpada com sessão persistente</span>
          </label>
          <label className="lw__field">
            <span>Filtro que o celular assina</span>
            <select
              value={house.appFilter}
              onChange={(e) => step((h) => setAppFilter(h, e.target.value))}
            >
              {APP_FILTERS.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="mqtt__panels">
          <div className="lw__output">
            <p className="lw__value-label">Na tela do celular</p>
            {phone.length === 0 ? (
              <p className="lw__note">Nada recebido ainda.</p>
            ) : (
              <dl className="mqtt__phone">
                {phone.map(([topic, payload]) => (
                  <div key={topic}>
                    <dt>{topic}</dt>
                    <dd>{payload}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
          <div className="lw__output">
            <p className="lw__value-label">Mensagens no broker (a mais nova em cima)</p>
            <ol
              className="mqtt__log"
              aria-live="polite"
              aria-label="Mensagens no broker"
              tabIndex={0}
            >
              {house.log.length === 0 && <li className="lw__note">Nenhuma ainda.</li>}
              {house.log.map((l) => (
                <li key={l.n}>
                  <strong>{l.from === 'broker' ? 'Broker' : NAMES[l.from]}</strong>{' '}
                  <code>
                    {l.message.topic} = {l.message.payload}
                  </code>
                  <span className="lw__note">
                    {l.message.retain ? ' · retida' : ''} · QoS {l.message.qos} →{' '}
                    {l.to.length ? l.to.map((c) => NAMES[c]).join(', ') : 'ninguém recebeu'}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
