/*
 * Lesson 48.2: run a critical section in C and with an RAII guard through
 * three paths, and see whether the interrupts come back on.
 */
import { useId, useState } from 'react';
import CodeListing from '../embarcados/CodeListing';
import { CAMINHOS, CODIGO, CONSEQUENCIAS, executar, type Caminho, type Versao } from './trava';
import '../m00/widget.css';
import '../embarcados/embarcados.css';

export default function TravaRaii() {
  const titleId = useId();
  const [versao, setVersao] = useState<Versao>('c');
  const [caminho, setCaminho] = useState<Caminho>('normal');
  const [rodou, setRodou] = useState(false);
  const r = executar(versao, caminho);

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">RAII</p>
        <h3 className="lw__title" id={titleId}>
          A trava que não dá para esquecer
        </h3>
        <p className="lw__lead">
          A função põe um valor numa fila que uma interrupção também usa, por isso desliga as
          interrupções enquanto mexe nela. Escolha a versão e o caminho, e execute.
        </p>
      </div>
      <div className="lw__body">
        <div className="lw__controls lw__controls--cols">
          <label className="lw__field">
            <span className="lw__legend">Versão</span>
            <select
              value={versao}
              onChange={(e) => {
                setVersao(e.target.value as Versao);
                setRodou(false);
              }}
            >
              <option value="c">C: desligar e religar à mão</option>
              <option value="raii">C++: objeto SecaoCritica (RAII)</option>
            </select>
          </label>
          <label className="lw__field">
            <span className="lw__legend">Caminho</span>
            <select
              value={caminho}
              onChange={(e) => {
                setCaminho(e.target.value as Caminho);
                setRodou(false);
              }}
            >
              {CAMINHOS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nome}
                </option>
              ))}
            </select>
          </label>
        </div>
        <p className="lw__note">{CAMINHOS.find((c) => c.id === caminho)!.descricao}.</p>
        <CodeListing
          code={CODIGO[versao]}
          label={`fila_colocar em ${versao === 'c' ? 'C' : 'C++'}`}
          on={rodou ? r.linhas : []}
          bad={rodou && !r.irqLigadas ? [4] : []}
        />
        <button type="button" className="lw__btn lw__btn--primary" onClick={() => setRodou(true)}>
          Executar fila_colocar()
        </button>
        {rodou && (
          <>
            <ol className="emb__mono" style={{ fontSize: '0.8125rem', paddingLeft: '1.25rem' }}>
              {r.passos.map((p, i) => (
                <li key={i}>
                  linha {p.linha}: {p.texto}
                </li>
              ))}
            </ol>
            <p
              className={`lw__status ${r.irqLigadas ? 'lw__status--ok' : 'lw__status--danger'}`}
              aria-live="polite"
              data-irq={r.irqLigadas ? 'ligadas' : 'desligadas'}
            >
              <span className="lw__status-dot" aria-hidden="true" />
              {r.irqLigadas
                ? `Voltou ${r.retorno ? 'true' : 'false'} com as interrupções ligadas.`
                : 'Voltou false com as interrupções DESLIGADAS. A placa não trava agora: ela vai parando.'}
            </p>
            {!r.irqLigadas && (
              <ul className="lw__note">
                {CONSEQUENCIAS.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
    </section>
  );
}
