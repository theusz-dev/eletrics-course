/*
 * Lesson 47.9: an A/B update with a power cut at any step, compared with
 * writing over the only system partition.
 */
import { useId, useState } from 'react';
import { PASSOS, simular, type Modo } from './ab';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m47.css';

const DESFECHO = {
  v1: 'Voltou na versão 1',
  v2: 'Rodando a versão 2',
  rollback: 'Voltou sozinho para a versão 1',
  tijolo: 'A placa não inicia',
} as const;

export default function AtualizacaoAB() {
  const titleId = useId();
  const [modo, setModo] = useState<Modo>('ab');
  const [corte, setCorte] = useState(-1);
  const [quebrada, setQuebrada] = useState(false);
  const [rodou, setRodou] = useState(false);
  const passos = PASSOS[modo];
  const sim = simular(modo, corte, quebrada);
  const reset = () => setRodou(false);

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Atualização A/B</p>
        <h3 className="lw__title" id={titleId}>
          Corte a energia no meio da atualização
        </h3>
        <p className="lw__lead">
          Escolha o esquema, o passo em que a energia cai e se a versão nova tem defeito. Depois
          religue a placa e veja como ela volta.
        </p>
      </div>
      <div className="lw__body">
        <fieldset className="lw__group">
          <legend className="lw__legend">Esquema</legend>
          <div className="lw__choices">
            {(['ab', 'unica'] as Modo[]).map((m) => (
              <label key={m} className="lw__choice">
                <input
                  type="radio"
                  name="modo-ab"
                  checked={modo === m}
                  onChange={() => {
                    setModo(m);
                    setCorte(-1);
                    reset();
                  }}
                />
                {m === 'ab' ? 'Duas partições (A/B)' : 'Uma partição, gravar por cima'}
              </label>
            ))}
          </div>
        </fieldset>
        {modo === 'ab' && (
          <div className="m47__slots">
            <p className="m47__slot" data-ativo={rodou && sim.slot === 'A' ? '' : undefined}>
              <span>Partição A</span>
              <strong>versão 1</strong>
            </p>
            <p className="m47__slot" data-ativo={rodou && sim.slot === 'B' ? '' : undefined}>
              <span>Partição B</span>
              <strong>
                {rodou && (sim.slot === 'B' || sim.desfecho === 'rollback')
                  ? 'versão 2'
                  : 'versão 1 (antiga)'}
              </strong>
            </p>
          </div>
        )}
        <fieldset className="lw__group">
          <legend className="lw__legend">A energia cai durante</legend>
          <div className="lw__choices lw__choices--stack">
            <label className="lw__choice">
              <input
                type="radio"
                name="corte"
                checked={corte === -1}
                onChange={() => {
                  setCorte(-1);
                  reset();
                }}
              />
              Nenhum passo: a energia não cai
            </label>
            {passos.map((p, i) => (
              <label key={p.id} className="lw__choice">
                <input
                  type="radio"
                  name="corte"
                  checked={corte === i}
                  onChange={() => {
                    setCorte(i);
                    reset();
                  }}
                />
                {i + 1}. {p.nome}
              </label>
            ))}
          </div>
        </fieldset>
        {corte >= 0 && <p className="lw__note">{passos[corte]!.explica}</p>}
        <label className="lw__check">
          <input
            type="checkbox"
            checked={quebrada}
            onChange={(e) => {
              setQuebrada(e.target.checked);
              reset();
            }}
          />
          A versão 2 tem um defeito: a aplicação não sobe
        </label>
        <button type="button" className="lw__btn lw__btn--primary" onClick={() => setRodou(true)}>
          Atualizar e religar a placa
        </button>
        {rodou && (
          <>
            <p
              className={`lw__status ${sim.desfecho === 'tijolo' ? 'lw__status--danger' : sim.desfecho === 'v2' ? 'lw__status--ok' : 'lw__status--warn'}`}
              aria-live="polite"
              data-desfecho={sim.desfecho}
            >
              <span className="lw__status-dot" aria-hidden="true" />
              <strong>{DESFECHO[sim.desfecho]}.</strong> {sim.texto}
            </p>
            <pre className="emb__term-log m47__console" aria-label="Console no boot seguinte">
              {sim.console.join('\n')}
            </pre>
          </>
        )}
      </div>
    </section>
  );
}
