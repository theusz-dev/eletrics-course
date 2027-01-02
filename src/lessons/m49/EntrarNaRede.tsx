/*
 * Lesson 49.6: step through an OTAA join and the first uplink and downlink,
 * with a fault that breaks the flow where it really breaks.
 */
import { useId, useState } from 'react';
import { FALHAS, passos, type Falha } from './lorawan';
import MapaDaRede from './MapaDaRede';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m49.css';

export default function EntrarNaRede() {
  const titleId = useId();
  const [falha, setFalha] = useState<Falha>('nenhuma');
  const [k, setK] = useState(0);

  const lista = passos(falha);
  const p = lista[k - 1];
  const fim = k >= lista.length;
  const quebrou = p?.estado === 'falha';
  const resultado = quebrou ? 'falha' : fim ? 'entregue' : 'andando';

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">LoRaWAN</p>
        <h3 className="lw__title" id={titleId}>
          Entrar na rede e enviar uma mensagem
        </h3>
        <p className="lw__lead">
          Uma estação de campo em classe A, ativação OTAA, na faixa AU915. Avance passo a passo e
          depois escolha uma falha para ver onde tudo para.
        </p>
      </div>
      <div className="lw__body">
        <label className="lw__field">
          <span className="lw__legend">Situação</span>
          <select
            value={falha}
            onChange={(e) => {
              setFalha(e.target.value as Falha);
              setK(0);
            }}
          >
            {FALHAS.map((f) => (
              <option key={f.id} value={f.id}>
                {f.nome}
              </option>
            ))}
          </select>
        </label>
        <div className="emb__scroll" tabIndex={0} aria-label="Diagrama da rede">
          <MapaDaRede passo={p} n={k} />
        </div>
        {p && (
          <p className="lw__note" data-passo={k}>
            <strong>
              {k}. {p.titulo}.
            </strong>{' '}
            {p.detalhe}
          </p>
        )}
        <div className="emb__tabs" role="group" aria-label="Controle">
          <button
            type="button"
            className="lw__btn lw__btn--primary"
            disabled={fim || quebrou}
            onClick={() => setK((x) => x + 1)}
          >
            Próximo passo
          </button>
          <button type="button" className="lw__btn" onClick={() => setK(0)}>
            Recomeçar
          </button>
        </div>
        {k > 0 && (
          <ol className="z49__diario" aria-label="Mensagens até agora">
            {lista.slice(0, k).map((m, i) => (
              <li key={i} className={m.estado === 'falha' ? 'z49__diario--bad' : undefined}>
                {m.titulo}
              </li>
            ))}
          </ol>
        )}
        <p
          className={`lw__status ${quebrou ? 'lw__status--danger' : fim ? 'lw__status--ok' : ''}`}
          aria-live="polite"
          data-resultado={resultado}
        >
          <span className="lw__status-dot" aria-hidden="true" />
          {quebrou
            ? 'Parou aqui. Repare que o dispositivo não recebe aviso nenhum: em LoRaWAN, falha costuma ser silêncio.'
            : fim
              ? 'Entrou na rede, a leitura chegou à aplicação e a nova configuração desceu.'
              : k === 0
                ? 'O dispositivo acabou de ligar e ainda não está na rede.'
                : `Passo ${k} de ${lista.length}.`}
        </p>
      </div>
    </section>
  );
}
