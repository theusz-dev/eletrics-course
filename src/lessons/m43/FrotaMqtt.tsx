/*
 * Lesson 43.4: 100 devices, one broker, an hour of a bad network. QoS,
 * offline queue and persistent session decide what reaches the backend.
 */
import { useId, useState } from 'react';
import { MQTT_DEFAULT, offlineDetection, simulateMqtt } from './mqtt';
import { formatNumber } from '../m00/formato';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m43.css';

export default function FrotaMqtt() {
  const titleId = useId();
  const qId = useId();
  const lId = useId();
  const kId = useId();
  const [qos, setQos] = useState<0 | 1>(0);
  const [loss, setLoss] = useState(0.05);
  const [offlineQueue, setOq] = useState(false);
  const [persistentBackend, setPb] = useState(false);
  const [keepAlive, setKa] = useState(60);
  const [lastWill, setLw] = useState(false);
  const r = simulateMqtt({ ...MQTT_DEFAULT, qos, loss, offlineQueue, persistentBackend });
  const det = offlineDetection(keepAlive, lastWill);
  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">MQTT</p>
        <h3 className="lw__title" id={titleId}>
          Cem dispositivos, um broker e uma hora de rede ruim
        </h3>
        <p className="lw__lead">
          Cada dispositivo publica uma medida por minuto. Aos 30 minutos o broker reinicia e fica 3
          minutos fora; aos 45, o servidor que grava o histórico fica 3 minutos fora.
        </p>
      </div>
      <div className="lw__body">
        <div className="lw__controls lw__controls--cols">
          <label className="lw__field" htmlFor={qId}>
            <span className="lw__legend">QoS das publicações</span>
            <select id={qId} value={qos} onChange={(e) => setQos(Number(e.target.value) as 0 | 1)}>
              <option value={0}>0: no máximo uma vez</option>
              <option value={1}>1: pelo menos uma vez</option>
            </select>
          </label>
          <label className="lw__field" htmlFor={lId}>
            <span className="lw__legend">Pacotes perdidos na rede</span>
            <select id={lId} value={loss} onChange={(e) => setLoss(Number(e.target.value))}>
              {[0, 0.05, 0.2].map((v) => (
                <option key={v} value={v}>
                  {formatNumber(v * 100, 0)} %
                </option>
              ))}
            </select>
          </label>
        </div>
        <label className="lw__check">
          <input type="checkbox" checked={offlineQueue} onChange={(e) => setOq(e.target.checked)} />
          O dispositivo guarda as mensagens sem confirmação enquanto o broker está fora (só vale com
          QoS 1)
        </label>
        <label className="lw__check">
          <input
            type="checkbox"
            checked={persistentBackend}
            onChange={(e) => setPb(e.target.checked)}
          />
          O servidor se inscreve com sessão persistente (o broker guarda para ele, com QoS 1)
        </label>
        <div className="emb__tiles">
          <p className="emb__tile">
            <span>Medidas enviadas</span>
            <strong>{formatNumber(r.sent, 0)}</strong>
          </p>
          <p className="emb__tile">
            <span>Chegaram ao histórico</span>
            <strong data-entregues={r.delivered}>{formatNumber(r.delivered, 0)}</strong>
          </p>
          <p className={`emb__tile ${r.lost ? 'emb__tile--danger' : 'emb__tile--ok'}`}>
            <span>Perdidas</span>
            <strong data-perdidas={r.lost}>{formatNumber(r.lost, 0)}</strong>
          </p>
          <p className={`emb__tile ${r.duplicates ? 'emb__tile--warn' : ''}`}>
            <span>Chegaram repetidas</span>
            <strong data-duplicadas={r.duplicates}>{formatNumber(r.duplicates, 0)}</strong>
          </p>
          <p className="emb__tile">
            <span>Retransmissões</span>
            <strong>{formatNumber(r.retries, 0)}</strong>
          </p>
        </div>
        <h4>Quando um dispositivo morre</h4>
        <div className="lw__controls lw__controls--cols">
          <label className="lw__field" htmlFor={kId}>
            <span className="lw__legend">Keep alive</span>
            <select id={kId} value={keepAlive} onChange={(e) => setKa(Number(e.target.value))}>
              {[30, 60, 120].map((v) => (
                <option key={v} value={v}>
                  {v} s
                </option>
              ))}
            </select>
          </label>
          <label className="lw__check">
            <input type="checkbox" checked={lastWill} onChange={(e) => setLw(e.target.checked)} />
            Conectar com última vontade: “offline”, retida, no tópico de estado
          </label>
        </div>
        <p
          className={`lw__status ${det === null ? 'lw__status--warn' : 'lw__status--ok'}`}
          data-deteccao={det ?? 'nunca'}
          aria-live="polite"
        >
          <span className="lw__status-dot" aria-hidden="true" />
          <span>
            {det === null
              ? 'Se o dispositivo perde a energia, o aplicativo continua mostrando “online” e o último valor, sem saber que ele morreu.'
              : `Sem notícias por ${det} s (1,5 × keep alive), o broker publica “offline” no lugar do dispositivo, e o aplicativo mostra na hora.`}
          </span>
        </p>
      </div>
    </section>
  );
}
