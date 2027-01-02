/*
 * Lesson 50.6: one EtherCAT frame going through every node and coming back,
 * step by step, with the working counter, and the cycle time compared with
 * one request and one response per device.
 */
import { useId, useMemo, useState } from 'react';
import { formatNumber } from '../m00/formato';
import { bytesDoQuadro, cicloEthercat, cicloPorAparelho, nos, percurso } from './ethercat';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m50.css';

export default function CicloEthercat() {
  const titleId = useId();
  const [n, setN] = useState(6);
  const [bytes, setBytes] = useState(4);
  const [desligado, setDesligado] = useState(-1);
  const [passo, setPasso] = useState(0);
  const lista = useMemo(() => nos(n, bytes), [n, bytes]);
  const passos = useMemo(
    () => percurso(lista, desligado >= 0 ? desligado : undefined),
    [lista, desligado],
  );
  const p = passos[Math.min(passo, passos.length - 1)]!;
  const ec = cicloEthercat(lista);
  const pa = cicloPorAparelho(lista);
  const fim = passo >= passos.length - 1;
  const reset = () => setPasso(0);

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">EtherCAT</p>
        <h3 className="lw__title" id={titleId}>
          Um quadro para todos
        </h3>
        <p className="lw__lead">
          Em vez de perguntar a cada aparelho, o mestre manda um quadro só, que atravessa todos os
          nós e volta. Avance passo a passo.
        </p>
      </div>
      <div className="lw__body">
        <div className="lw__controls lw__controls--cols">
          <label className="lw__range">
            <span className="lw__range-head">
              <span>Nós na linha</span>
              <strong>{n}</strong>
            </span>
            <input
              type="range"
              min={2}
              max={16}
              value={n}
              onChange={(e) => {
                setN(Number(e.target.value));
                setDesligado(-1);
                reset();
              }}
            />
          </label>
          <label className="lw__field">
            <span className="lw__legend">Bytes de saída e de entrada por nó</span>
            <select
              value={bytes}
              onChange={(e) => {
                setBytes(Number(e.target.value));
                reset();
              }}
            >
              {[2, 4, 16, 32].map((b) => (
                <option key={b} value={b}>
                  {b} + {b}
                </option>
              ))}
            </select>
          </label>
          <label className="lw__field">
            <span className="lw__legend">Cabo desligado</span>
            <select
              value={desligado}
              onChange={(e) => {
                setDesligado(Number(e.target.value));
                reset();
              }}
            >
              <option value={-1}>Nenhum</option>
              {lista.slice(1).map((x, i) => (
                <option key={x.nome} value={i + 1}>
                  Antes do nó {i + 2}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="m50__nos" role="list" aria-label="Nós EtherCAT">
          <div
            role="listitem"
            className={`m50__no ${p.onde === -1 || p.onde === n ? 'm50__no--aqui' : ''}`}
          >
            <strong>Mestre</strong>
            <span>{p.onde === n ? 'recebeu' : p.onde === -1 ? 'enviando' : ''}</span>
          </div>
          {lista.map((x, i) => {
            const morto = desligado >= 0 && i >= desligado;
            const cls = [
              'm50__no',
              p.trocou[i] ? 'm50__no--feito' : '',
              p.onde === i ? 'm50__no--aqui' : '',
              morto ? 'm50__no--morto' : '',
            ]
              .filter(Boolean)
              .join(' ');
            return (
              <div
                key={x.nome}
                role="listitem"
                className={cls}
                aria-label={`${x.nome}${p.trocou[i] ? ', dados trocados' : ''}${morto ? ', sem comunicação' : ''}`}
              >
                <strong>{i + 1}</strong>
                <span>{x.nome.replace(/ \d+$/, '')}</span>
              </div>
            );
          })}
        </div>
        <p className="lw__note" aria-live="polite" data-passo={passo}>
          {p.texto}
        </p>
        <div className="emb__tabs">
          <button
            type="button"
            className="lw__btn"
            disabled={passo === 0}
            onClick={() => setPasso((x) => x - 1)}
          >
            Voltar
          </button>
          <button
            type="button"
            className="lw__btn lw__btn--primary"
            disabled={fim}
            onClick={() => setPasso((x) => x + 1)}
          >
            Avançar o quadro
          </button>
          <button type="button" className="lw__btn" onClick={reset}>
            Recomeçar
          </button>
        </div>
        <div className="emb__tiles">
          <p className={`emb__tile ${fim && p.wkc !== 3 * n ? 'emb__tile--danger' : ''}`}>
            <span>Working counter (WKC)</span>
            <strong data-wkc>
              {p.wkc} de {3 * n}
            </strong>
          </p>
          <p className="emb__tile">
            <span>Quadro na linha</span>
            <strong>{bytesDoQuadro(lista)} bytes</strong>
          </p>
          <p className="emb__tile emb__tile--ok">
            <span>Ciclo EtherCAT</span>
            <strong data-ciclo-ecat>{formatNumber(ec, 1)} µs</strong>
          </p>
          <p className="emb__tile">
            <span>Perguntando a um por vez</span>
            <strong>{formatNumber(pa / 1000, 2)} ms</strong>
          </p>
        </div>
        <p className="emb__legend">
          <span>100 Mbit/s: 80 ns por byte</span>
          <span>Atraso de cada nó: cerca de 1 µs (ilustrativo)</span>
          <span>
            Um por vez: pedido e resposta mínimos e 200 µs de pilha TCP/IP em cada aparelho
            (ilustrativo)
          </span>
        </p>
      </div>
    </section>
  );
}
