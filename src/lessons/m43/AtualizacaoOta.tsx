/*
 * Lesson 43.7: an OTA update with two app partitions, with faults injected
 * and the signature check and rollback turned on or off.
 */
import { useId, useState } from 'react';
import MapaDaFlash from './MapaDaFlash';
import { OTA_FAULTS, PARTITIONS, runOta, type OtaEnd, type OtaFault } from './ota';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m43.css';

const END: Record<OtaEnd, { text: string; cls: string }> = {
  atualizado: { text: 'Atualizado para a v1.5.0.', cls: 'lw__status--ok' },
  mantido: {
    text: 'Continua na v1.4.0, funcionando. Tenta de novo mais tarde.',
    cls: 'lw__status--ok',
  },
  rollback: {
    text: 'Voltou sozinho para a v1.4.0, e o servidor ficou sabendo.',
    cls: 'lw__status--warn',
  },
  tijolo: {
    text: 'A placa ficou sem conserto remoto: só com alguém indo até ela.',
    cls: 'lw__status--danger',
  },
  invadido: { text: 'A placa roda um firmware de outra pessoa.', cls: 'lw__status--danger' },
};

export default function AtualizacaoOta() {
  const titleId = useId();
  const fId = useId();
  const [fault, setFault] = useState<OtaFault>('nenhum');
  const [verifySignature, setSig] = useState(true);
  const [rollback, setRb] = useState(true);
  const r = runOta(fault, { verifySignature, rollback });
  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Atualização remota</p>
        <h3 className="lw__title" id={titleId}>
          Uma atualização que pode dar errado
        </h3>
        <p className="lw__lead">
          A flash tem duas partições de aplicação. A atualização sempre vai para a que não está
          rodando, e só vira a oficial depois de provar que funciona.
        </p>
      </div>
      <div className="lw__body">
        <MapaDaFlash r={r} fault={fault} />
        <div className="emb__scroll" tabIndex={0} role="region" aria-label="Tabela de partições">
          <table className="emb__table">
            <thead>
              <tr>
                <th scope="col">Partição</th>
                <th scope="col">Tipo</th>
                <th scope="col">Endereço</th>
                <th scope="col">Tamanho</th>
              </tr>
            </thead>
            <tbody>
              {PARTITIONS.map((p) => (
                <tr key={p.name} data-ativa={p.name === r.slot ? 'sim' : 'nao'}>
                  <th scope="row">
                    <span className="emb__mono">{p.name}</span>
                    {p.name === r.slot ? ' (rodando no fim)' : ''}
                  </th>
                  <td>{p.type}</td>
                  <td className="emb__mono">{p.offset}</td>
                  <td>{p.size}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <label className="lw__field" htmlFor={fId}>
          <span className="lw__legend">O que acontece</span>
          <select id={fId} value={fault} onChange={(e) => setFault(e.target.value as OtaFault)}>
            {OTA_FAULTS.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
        </label>
        <label className="lw__check">
          <input
            type="checkbox"
            checked={verifySignature}
            onChange={(e) => setSig(e.target.checked)}
          />
          Verificar a assinatura da imagem
        </label>
        <label className="lw__check">
          <input type="checkbox" checked={rollback} onChange={(e) => setRb(e.target.checked)} />
          Rollback: a imagem nova só vale depois do autoteste
        </label>
        <ol className="m43__steps">
          {r.log.map((l, i) => (
            <li key={i} data-status={l.kind}>
              <strong>{l.stage}</strong>
              <span>{l.text}</span>
            </li>
          ))}
        </ol>
        <p className={`lw__status ${END[r.end].cls}`} data-final={r.end} aria-live="polite">
          <span className="lw__status-dot" aria-hidden="true" />
          <span>
            Rodando: {r.running} em {r.slot}. {END[r.end].text}
          </span>
        </p>
      </div>
    </section>
  );
}
