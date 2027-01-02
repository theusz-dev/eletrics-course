/*
 * Lesson 43.10: one day of the workshop sensor with four faults. Turn the
 * defenses on one by one and see which readings survive.
 */
import { useId, useState } from 'react';
import { FAULTS, READINGS_PER_DAY, simulateDay, type Defenses, NONE } from './oficina';
import { formatNumber } from '../m00/formato';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m43.css';

const DEFENSES: readonly { id: keyof Defenses; name: string }[] = [
  { id: 'buffer', name: 'Guardar as medidas até o envio dar certo' },
  { id: 'qos1', name: 'QoS 1, e só apagar do buffer depois do PUBACK' },
  { id: 'backoff', name: 'Desistir rápido da conexão e tentar no próximo despertar' },
  { id: 'rollback', name: 'Atualização com autoteste e rollback' },
  { id: 'atomicWrite', name: 'Gravar o buffer em duas cópias, com CRC' },
];

export default function UmDiaDoSensor() {
  const titleId = useId();
  const [d, setD] = useState<Defenses>(NONE);
  const r = simulateDay(d);
  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Oficina</p>
        <h3 className="lw__title" id={titleId}>
          Um dia ruim do sensor a bateria
        </h3>
        <p className="lw__lead">
          Uma medida a cada 5 minutos, {READINGS_PER_DAY} por dia. Quatro coisas dão errado, nos
          horários da tabela. Ligue as defesas e veja o que sobrevive.
        </p>
      </div>
      <div className="lw__body">
        <fieldset className="lw__group">
          <legend className="lw__legend">Defesas do firmware</legend>
          {DEFENSES.map((x) => (
            <label key={x.id} className="lw__check">
              <input
                type="checkbox"
                checked={d[x.id]}
                onChange={(e) => setD({ ...d, [x.id]: e.target.checked })}
              />
              {x.name}
            </label>
          ))}
        </fieldset>
        <div className="emb__scroll" tabIndex={0} role="region" aria-label="O dia, falha por falha">
          <table className="emb__table">
            <thead>
              <tr>
                <th scope="col">Hora</th>
                <th scope="col">O que acontece</th>
                <th scope="col">Medidas perdidas</th>
                <th scope="col">Resultado</th>
              </tr>
            </thead>
            <tbody>
              {r.lines.map((l, i) => (
                <tr key={i} data-perdidas-falha={l.lost}>
                  <td className="emb__mono">{FAULTS[i]!.at}</td>
                  <th scope="row">{l.fault}</th>
                  <td className="emb__num">{l.lost}</td>
                  <td>{l.text}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="emb__tiles">
          <p className={`emb__tile ${r.lost > 10 ? 'emb__tile--danger' : 'emb__tile--ok'}`}>
            <span>Medidas que chegaram</span>
            <strong data-entregues={r.delivered}>
              {r.delivered} de {READINGS_PER_DAY}
            </strong>
          </p>
          <p className="emb__tile">
            <span>Perdidas</span>
            <strong data-perdidas={r.lost}>{r.lost}</strong>
          </p>
          <p className="emb__tile">
            <span>Repetidas (o servidor descarta)</span>
            <strong>{r.duplicates}</strong>
          </p>
          <p className="emb__tile">
            <span>Firmware no fim do dia</span>
            <strong data-versao={r.version}>{r.version}</strong>
          </p>
          <p className="emb__tile">
            <span>Bateria gasta tentando conectar</span>
            <strong>{formatNumber(r.retryMah, 1)} mAh</strong>
          </p>
        </div>
      </div>
    </section>
  );
}
