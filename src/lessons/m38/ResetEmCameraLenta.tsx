/*
 * Lesson 38.3: step through reset, from the two vector-table reads to main,
 * with an optional defect in the startup.
 */
import { useId, useState } from 'react';
import CodeListing from '../embarcados/CodeListing';
import { FAULTS, STARTUP_C, formatWord, resetSteps, type ResetFault } from './reset';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m38.css';

export default function ResetEmCameraLenta() {
  const titleId = useId();
  const selectId = useId();
  const [fault, setFault] = useState<ResetFault>('nenhum');
  const [n, setN] = useState(0);
  const steps = resetSteps(fault);
  const cur = n > 0 ? steps[n - 1]! : null;
  const done = n >= steps.length;

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Startup</p>
        <h3 className="lw__title" id={titleId}>
          Do reset ao main, em câmera lenta
        </h3>
        <p className="lw__lead">
          Avance passo a passo pelo que o processador faz depois do reset. Depois escolha um defeito
          no startup e veja onde e como ele aparece.
        </p>
      </div>
      <div className="lw__body">
        <label className="lw__field" htmlFor={selectId}>
          <span className="lw__legend">Startup</span>
          <select
            id={selectId}
            value={fault}
            onChange={(e) => {
              setFault(e.target.value as ResetFault);
              setN(0);
            }}
          >
            {FAULTS.map((f) => (
              <option key={f.id} value={f.id}>
                {f.label}
              </option>
            ))}
          </select>
        </label>
        <CodeListing
          code={STARTUP_C}
          label="Startup em C e tabela de vetores"
          on={cur ? [cur.line] : []}
          bad={cur?.status === 'falha' ? [cur.line] : []}
        />
        <div className="emb__tiles">
          <p className="emb__tile">
            <span>SP (pilha)</span>
            <strong data-sp>{cur?.sp != null ? formatWord(cur.sp) : '?'}</strong>
          </p>
          <p className="emb__tile">
            <span>PC (próxima instrução)</span>
            <strong data-pc>{cur?.pc != null ? formatWord(cur.pc) : '?'}</strong>
          </p>
          <p className={`emb__tile ${cur?.data === 'copiada' ? 'emb__tile--ok' : ''}`}>
            <span>.data na RAM</span>
            <strong data-secao-data={cur?.data ?? 'lixo'}>
              {cur?.data === 'copiada' ? 'valores iniciais' : 'lixo'}
            </strong>
          </p>
          <p className={`emb__tile ${cur?.bss === 'zerada' ? 'emb__tile--ok' : ''}`}>
            <span>.bss na RAM</span>
            <strong data-secao-bss={cur?.bss ?? 'lixo'}>
              {cur?.bss === 'zerada' ? 'zeros' : 'lixo'}
            </strong>
          </p>
        </div>
        <div className="m38__row">
          <button
            type="button"
            className="lw__btn lw__btn--primary"
            disabled={done}
            onClick={() => setN((k) => k + 1)}
          >
            {n === 0 ? 'Apertar o reset' : 'Próximo passo'}
          </button>
          <button type="button" className="lw__btn" disabled={n === 0} onClick={() => setN(0)}>
            Recomeçar
          </button>
          <span className="lw__note">
            Passo {n} de {steps.length}
          </span>
        </div>
        {cur && (
          <p
            className={`lw__status ${cur.status === 'falha' ? 'lw__status--danger' : 'lw__status--ok'}`}
            aria-live="polite"
            data-passo={n}
            data-status={cur.status}
          >
            <span className="lw__status-dot" aria-hidden="true" />
            <span>
              <strong>{cur.title}.</strong> {cur.detail}
            </span>
          </p>
        )}
      </div>
    </section>
  );
}
