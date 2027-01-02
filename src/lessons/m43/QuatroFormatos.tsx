/*
 * Lesson 43.5: the same reading in JSON, CBOR, Protocol Buffers and a packed
 * struct, with the protocol around it and what it costs on a slow link.
 */
import { useId, useState } from 'react';
import { FORMATS, READING, airtimeMs, encode, overhead, toHex, type Transport } from './formatos';
import { formatNumber } from '../m00/formato';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m43.css';

const TRANSPORTS: readonly { id: Transport | 'nada'; name: string }[] = [
  { id: 'nada', name: 'Só a carga' },
  { id: 'mqtt', name: 'Dentro de um PUBLISH do MQTT' },
  { id: 'coap', name: 'Dentro de um POST do CoAP' },
  { id: 'http', name: 'Dentro de um POST do HTTP' },
];

/** Readings per month at one every 5 minutes. */
const PER_MONTH = 12 * 24 * 30;

export default function QuatroFormatos() {
  const titleId = useId();
  const tId = useId();
  const [tr, setTr] = useState<Transport | 'nada'>('nada');
  const rows = FORMATS.map((f) => {
    const b = encode(f.id);
    const total = b.length + (tr === 'nada' ? 0 : overhead(tr, b.length));
    return { ...f, bytes: b, total };
  });
  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Formatos de dados</p>
        <h3 className="lw__title" id={titleId}>
          A mesma leitura em quatro formatos
        </h3>
        <p className="lw__lead">
          Sala 03, {formatNumber(READING.tempC, 2)} °C, {formatNumber(READING.humidity, 1)} % de
          umidade, bateria em {formatNumber(READING.batteryMv, 0)} mV, com o horário. Os bytes
          abaixo são gerados de verdade por codificadores de cada formato.
        </p>
      </div>
      <div className="lw__body">
        <label className="lw__field" htmlFor={tId}>
          <span className="lw__legend">Protocolo em volta</span>
          <select id={tId} value={tr} onChange={(e) => setTr(e.target.value as Transport | 'nada')}>
            {TRANSPORTS.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </label>
        <div className="emb__scroll" tabIndex={0} role="region" aria-label="Tamanhos por formato">
          <table className="emb__table">
            <thead>
              <tr>
                <th scope="col">Formato</th>
                <th scope="col">Bytes da carga</th>
                <th scope="col">Bytes com o protocolo</th>
                <th scope="col">Tempo no ar a 250 bit/s</th>
                <th scope="col">Por mês, uma a cada 5 min</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} data-formato={r.id} data-bytes={r.total}>
                  <th scope="row">{r.name}</th>
                  <td className="emb__num">{r.bytes.length}</td>
                  <td className="emb__num">{formatNumber(r.total, 0)}</td>
                  <td className="emb__num">{formatNumber(airtimeMs(r.total, 250), 0)} ms</td>
                  <td className="emb__num">{formatNumber((r.total * PER_MONTH) / 1024, 0)} KB</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="m43__cols">
          {rows.map((r) => (
            <div key={r.id} className="m43__card">
              <h4>
                {r.name}: {r.bytes.length} bytes
              </h4>
              <p className="m43__hex">{toHex(r.bytes)}</p>
            </div>
          ))}
        </div>
        <p className="lw__note">
          No Wi-Fi, a diferença quase não aparece. Numa rede de longo alcance e baixa velocidade, ou
          num plano de dados celular cobrado por megabyte, ela decide se o produto fecha a conta.
        </p>
      </div>
    </section>
  );
}
