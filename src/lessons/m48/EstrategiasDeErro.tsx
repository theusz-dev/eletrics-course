/*
 * Lesson 48.5: four ways to report a failed sensor read, side by side on
 * the same program. Pick a strategy and a failure.
 */
import { useId, useState } from 'react';
import CodeListing from '../embarcados/CodeListing';
import {
  ESTRATEGIAS,
  FALHAS,
  ORDEM,
  resultado,
  sabeOMotivo,
  type Estrategia,
  type Falha,
} from './erros';
import { bytes, diferenca } from './medidas';
import '../m00/widget.css';
import '../embarcados/embarcados.css';

export default function EstrategiasDeErro() {
  const titleId = useId();
  const [e, setE] = useState<Estrategia>('codigo');
  const [f, setF] = useState<Falha>('nack');
  const info = ESTRATEGIAS[e];
  const base = ESTRATEGIAS.codigo.tamanho;
  const motivo = sabeOMotivo(e, f);

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Tratamento de erros</p>
        <h3 className="lw__title" id={titleId}>
          Comparador de estratégias de erro
        </h3>
        <p className="lw__lead">
          A mesma função lê um sensor que pode falhar de três jeitos. Escolha como ela avisa o erro
          e o que deu errado.
        </p>
      </div>
      <div className="lw__body">
        <div className="emb__tabs" role="group" aria-label="Estratégia">
          {ORDEM.map((k) => (
            <button
              key={k}
              type="button"
              className="lw__btn"
              aria-pressed={k === e}
              onClick={() => setE(k)}
            >
              {ESTRATEGIAS[k].nome}
            </button>
          ))}
        </div>
        <label className="lw__field">
          <span className="lw__legend">O que acontece no barramento</span>
          <select value={f} onChange={(ev) => setF(ev.target.value as Falha)}>
            {FALHAS.map((x) => (
              <option key={x.id} value={x.id}>
                {x.nome}
              </option>
            ))}
          </select>
        </label>
        <CodeListing code={info.codigo} label={info.nome} />
        <p
          className={`lw__status ${motivo ? 'lw__status--ok' : 'lw__status--warn'}`}
          aria-live="polite"
          data-motivo={motivo ? 'sim' : 'nao'}
        >
          <span className="lw__status-dot" aria-hidden="true" />
          {resultado(e, f)}.
        </p>
        <div className="emb__tiles">
          <p
            className={`emb__tile ${info.tamanho.flash - base.flash > 5000 ? 'emb__tile--danger' : ''}`}
          >
            <span>Flash do programa</span>
            <strong data-flash={info.tamanho.flash}>{bytes(info.tamanho.flash)}</strong>
            <span>
              {e === 'codigo' ? 'a referência' : diferenca(info.tamanho.flash - base.flash)}
            </span>
          </p>
          <p className="emb__tile">
            <span>RAM</span>
            <strong>{bytes(info.tamanho.ram)}</strong>
            <span>{e === 'codigo' ? 'a referência' : diferenca(info.tamanho.ram - base.ram)}</span>
          </p>
        </div>
        <table className="emb__table">
          <tbody>
            <tr>
              <th scope="row">Quem chama sabe o motivo?</th>
              <td>{info.motivo ? 'Sim' : 'Não'}</td>
            </tr>
            <tr>
              <th scope="row">Dá para esquecer de conferir?</th>
              <td>{info.esquecer}</td>
            </tr>
            <tr>
              <th scope="row">Tempo para avisar o erro</th>
              <td>{info.tempo}</td>
            </tr>
          </tbody>
        </table>
        <p className="lw__note">
          <strong>Veredito:</strong> {info.veredito}
        </p>
      </div>
    </section>
  );
}
