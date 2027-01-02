/*
 * Lesson 49.8: a Zephyr BLE sensor seen from a phone app: advertise,
 * connect, discover the GATT table, subscribe to notifications. The bytes
 * are the real little endian encoding of the characteristics.
 */
import { useId, useState } from 'react';
import { formatNumber } from '../m00/formato';
import {
  ACAO,
  EXPLICA,
  ORDEM,
  bytesTemperatura,
  bytesUmidade,
  correnteAnuncio,
  mesesNaMoeda,
  proxima,
  type Fase,
} from './ble';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m49.css';

const INTERVALOS = [100, 500, 1000, 2000, 5000];

export default function SensorBle() {
  const titleId = useId();
  const [fase, setFase] = useState<Fase>('desligado');
  const [intervalo, setIntervalo] = useState(1000);
  const [temp, setTemp] = useState(23.45);
  const [notas, setNotas] = useState<string[]>([]);
  const i = ORDEM.indexOf(fase);
  const umid = 58.2;

  function avancar() {
    const f = proxima(fase);
    setFase(f);
    if (f !== 'notificando') setNotas([]);
  }

  function novaLeitura() {
    const t = Math.round((temp + 0.37) * 100) / 100;
    setTemp(t);
    if (fase === 'notificando')
      setNotas((n) =>
        [`Notificação 0x2A6E: ${bytesTemperatura(t)}  (${formatNumber(t, 2)} °C)`, ...n].slice(
          0,
          4,
        ),
      );
  }

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Bluetooth Low Energy no Zephyr</p>
        <h3 className="lw__title" id={titleId}>
          Um sensor BLE visto pelo celular
        </h3>
        <p className="lw__lead">
          O firmware Zephyr expõe o serviço de sensoriamento ambiental (0x181A). Siga as etapas e
          repare nos bytes que o celular recebe.
        </p>
      </div>
      <div className="lw__body">
        <ol className="z49__steps z49__steps--row" aria-label="Etapas">
          {ORDEM.map((f, k) => (
            <li
              key={f}
              className={k === i ? 'z49__step--on' : k < i ? 'z49__step--done' : undefined}
            >
              <strong>
                {['Desligado', 'Anunciando', 'Conectado', 'GATT lido', 'Notificando'][k]}
              </strong>
            </li>
          ))}
        </ol>
        <p className="lw__note" data-fase={fase}>
          {EXPLICA[fase]}
        </p>
        <div className="emb__tabs" role="group" aria-label="Ações">
          <button type="button" className="lw__btn lw__btn--primary" onClick={avancar}>
            {ACAO[fase]}
          </button>
          <button
            type="button"
            className="lw__btn"
            onClick={novaLeitura}
            disabled={fase === 'desligado'}
          >
            Sensor faz nova leitura
          </button>
        </div>
        {i >= ORDEM.indexOf('descoberto') && (
          <div className="emb__scroll" tabIndex={0} aria-label="Tabela GATT">
            <table className="emb__table">
              <thead>
                <tr>
                  <th>Item</th>
                  <th>UUID</th>
                  <th>Bytes</th>
                  <th>Valor</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Serviço de sensoriamento ambiental</td>
                  <td className="emb__mono">0x181A</td>
                  <td />
                  <td />
                </tr>
                <tr>
                  <td>Temperatura (sint16, 0,01 °C)</td>
                  <td className="emb__mono">0x2A6E</td>
                  <td className="emb__mono" data-bytes-temp>
                    {bytesTemperatura(temp)}
                  </td>
                  <td>{formatNumber(temp, 2)} °C</td>
                </tr>
                <tr>
                  <td>Umidade (uint16, 0,01 %)</td>
                  <td className="emb__mono">0x2A6F</td>
                  <td className="emb__mono">{bytesUmidade(umid)}</td>
                  <td>{formatNumber(umid, 2)} %</td>
                </tr>
              </tbody>
            </table>
          </div>
        )}
        {notas.length > 0 && (
          <ul
            className="emb__reg emb__mono"
            aria-live="polite"
            aria-label="Notificações recebidas"
            style={{ fontSize: '0.8125rem' }}
          >
            {notas.map((n, k) => (
              <li key={k}>{n}</li>
            ))}
          </ul>
        )}
        <label className="lw__field">
          <span className="lw__legend">Intervalo de anúncio</span>
          <select value={intervalo} onChange={(e) => setIntervalo(Number(e.target.value))}>
            {INTERVALOS.map((v) => (
              <option key={v} value={v}>
                {formatNumber(v, 0)} ms
              </option>
            ))}
          </select>
        </label>
        <div className="emb__tiles">
          <p className="emb__tile">
            <span>Corrente média anunciando</span>
            <strong data-corrente>{formatNumber(correnteAnuncio(intervalo), 1)} µA</strong>
          </p>
          <p className="emb__tile">
            <span>Duração numa CR2032 (só anunciando)</span>
            <strong>{formatNumber(mesesNaMoeda(intervalo), 0)} meses</strong>
          </p>
          <p className="emb__tile">
            <span>O celular acha o sensor em até</span>
            <strong>{formatNumber(intervalo / 1000, 1)} s</strong>
          </p>
        </div>
      </div>
    </section>
  );
}
