/*
 * Lesson 43.3: a phone app exploring a BLE environmental sensor. Read each
 * characteristic, see the raw little-endian bytes, and pay for the
 * connection interval in current and latency.
 */
import { useId, useState } from 'react';
import {
  GATT,
  decodeBigEndianByMistake,
  decodeChar,
  encodeChar,
  linkCost,
  type CharKind,
} from './ble';
import { toHex } from './formatos';
import { formatNumber } from '../m00/formato';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m43.css';

const INTERVALS = [7.5, 15, 50, 100, 500, 1000, 4000];

export default function SensorBLE() {
  const titleId = useId();
  const tId = useId();
  const iId = useId();
  const lId = useId();
  const mId = useId();
  const [temp, setTemp] = useState(23.45);
  const [read, setRead] = useState<CharKind | null>(null);
  const [wrongOrder, setWrong] = useState(false);
  const [intervalMs, setIntervalMs] = useState(50);
  const [latency, setLatency] = useState(0);
  const [mtu, setMtu] = useState<23 | 247>(23);
  const values: Record<CharKind, number | string> = {
    nome: 'Sensor-Sala',
    temperatura: temp,
    umidade: 61.2,
    bateria: 87,
  };
  const bytes = read ? encodeChar(read, values[read]) : [];
  const shown =
    read && wrongOrder && (read === 'temperatura' || read === 'umidade')
      ? decodeBigEndianByMistake(read, bytes)
      : read
        ? decodeChar(read, bytes)
        : null;
  const link = linkCost({ intervalMs, latency, mtu });
  const unit =
    read === 'temperatura' ? ' °C' : read === 'umidade' || read === 'bateria' ? ' %' : '';
  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Bluetooth Low Energy</p>
        <h3 className="lw__title" id={titleId}>
          O aplicativo conversa com o sensor
        </h3>
        <p className="lw__lead">
          A tabela é o que um aplicativo de exploração de BLE mostra ao se conectar: serviços,
          características e o que cada uma permite. Leia uma e veja os bytes que vêm pelo ar.
        </p>
      </div>
      <div className="lw__body">
        <label className="lw__range" htmlFor={tId}>
          <span className="lw__range-head">
            <span>Temperatura medida pelo sensor</span>
            <strong>{formatNumber(temp, 2)} °C</strong>
          </span>
          <input
            id={tId}
            type="range"
            min={-20}
            max={50}
            step={0.05}
            value={temp}
            onChange={(e) => setTemp(Number(e.target.value))}
          />
        </label>
        <div className="emb__scroll" tabIndex={0} role="region" aria-label="Tabela GATT do sensor">
          <table className="emb__table">
            <thead>
              <tr>
                <th scope="col">Serviço</th>
                <th scope="col">Característica</th>
                <th scope="col">Formato</th>
                <th scope="col">Permite</th>
                <th scope="col">Ação</th>
              </tr>
            </thead>
            <tbody>
              {GATT.map((c) => (
                <tr key={c.kind}>
                  <td>
                    {c.service} <span className="emb__mono">{c.serviceUuid}</span>
                  </td>
                  <th scope="row">
                    {c.name} <span className="emb__mono">{c.uuid}</span>
                  </th>
                  <td>{c.format}</td>
                  <td>{c.props.join(', ')}</td>
                  <td>
                    <button type="button" className="lw__btn" onClick={() => setRead(c.kind)}>
                      Ler {c.name.toLowerCase()}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <label className="lw__check">
          <input
            type="checkbox"
            checked={wrongOrder}
            onChange={(e) => setWrong(e.target.checked)}
          />
          O aplicativo junta os dois bytes na ordem errada (big-endian)
        </label>
        {read && (
          <div className="emb__tiles" aria-live="polite">
            <p className="emb__tile">
              <span>Bytes recebidos</span>
              <strong className="m43__hex" data-bytes={toHex(bytes)}>
                {toHex(bytes)}
              </strong>
            </p>
            <p
              className={`emb__tile ${wrongOrder && (read === 'temperatura' || read === 'umidade') ? 'emb__tile--danger' : ''}`}
            >
              <span>O aplicativo mostra</span>
              <strong data-valor={String(shown)}>
                {typeof shown === 'number'
                  ? formatNumber(shown, read === 'bateria' ? 0 : 2)
                  : shown}
                {unit}
              </strong>
            </p>
          </div>
        )}
        <h4>O custo da conexão</h4>
        <div className="lw__controls lw__controls--cols">
          <label className="lw__field" htmlFor={iId}>
            <span className="lw__legend">Intervalo de conexão</span>
            <select
              id={iId}
              value={intervalMs}
              onChange={(e) => setIntervalMs(Number(e.target.value))}
            >
              {INTERVALS.map((v) => (
                <option key={v} value={v}>
                  {formatNumber(v, v % 1 ? 1 : 0)} ms
                </option>
              ))}
            </select>
          </label>
          <label className="lw__field" htmlFor={lId}>
            <span className="lw__legend">Latência do periférico</span>
            <select id={lId} value={latency} onChange={(e) => setLatency(Number(e.target.value))}>
              {[0, 4, 9].map((v) => (
                <option key={v} value={v}>
                  {v === 0 ? 'nenhuma' : `pula até ${v} eventos`}
                </option>
              ))}
            </select>
          </label>
          <label className="lw__field" htmlFor={mId}>
            <span className="lw__legend">MTU</span>
            <select
              id={mId}
              value={mtu}
              onChange={(e) => setMtu(Number(e.target.value) as 23 | 247)}
            >
              <option value={23}>23 bytes (padrão)</option>
              <option value={247}>247 bytes (negociado)</option>
            </select>
          </label>
        </div>
        <div className="emb__tiles">
          <p className="emb__tile">
            <span>Corrente média do rádio</span>
            <strong data-corrente={link.avgUa}>{formatNumber(link.avgUa, 1)} µA</strong>
          </p>
          <p className="emb__tile">
            <span>Pior atraso de uma notificação</span>
            <strong data-atraso={link.worstLatencyMs}>
              {formatNumber(link.worstLatencyMs, link.worstLatencyMs % 1 ? 1 : 0)} ms
            </strong>
          </p>
          <p className="emb__tile">
            <span>Dados por notificação</span>
            <strong>{link.payload} bytes</strong>
          </p>
          <p className="emb__tile">
            <span>Vazão máxima aproximada</span>
            <strong>{formatNumber(link.maxBytesPerS, 0)} bytes/s</strong>
          </p>
        </div>
        <p className="lw__note">
          Valores típicos de um chip BLE: cada evento de conexão custa por volta de 15 µC. O
          datasheet do seu chip e uma medição de corrente dão os números reais.
        </p>
      </div>
    </section>
  );
}
