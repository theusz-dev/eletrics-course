/*
 * Lesson 37.6: the same wait-for-flag loop with and without volatile, at -O0
 * and -O2. Fire the interrupt and see whether main leaves the loop.
 */
import { useId, useState } from 'react';
import CodeListing from '../embarcados/CodeListing';
import { SOURCE, assembly, explain, loopExits, type Opt } from './volatil';
import '../m00/widget.css';
import '../embarcados/embarcados.css';

type Run = 'esperando' | 'saiu' | 'travado';

export default function OtimizadorVolatile() {
  const titleId = useId();
  const [vol, setVol] = useState(false);
  const [opt, setOpt] = useState<Opt>('O2');
  const [run, setRun] = useState<Run>('esperando');

  function change(fn: () => void) {
    fn();
    setRun('esperando');
  }

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">volatile</p>
        <h3 className="lw__title" id={titleId}>
          O laço que nunca vê a interrupção
        </h3>
        <p className="lw__lead">
          O main espera a interrupção da serial avisar que chegou um byte. Escolha se a variável é
          volatile e o nível de otimização, grave e mande um byte.
        </p>
      </div>
      <div className="lw__body">
        <div className="lw__controls lw__controls--cols">
          <label className="lw__check">
            <input
              type="checkbox"
              checked={vol}
              onChange={(e) => change(() => setVol(e.target.checked))}
            />
            Declarar <code>pronto</code> como volatile
          </label>
          <label className="lw__field">
            <span className="lw__legend">Otimização</span>
            <select value={opt} onChange={(e) => change(() => setOpt(e.target.value as Opt))}>
              <option value="O0">-O0 (depuração)</option>
              <option value="O2">-O2 (produção)</option>
            </select>
          </label>
        </div>
        <CodeListing
          code={SOURCE(vol)}
          label="Código em C"
          on={vol ? [1] : []}
          bad={!vol && opt === 'O2' ? [10] : []}
        />
        <CodeListing code={assembly(vol, opt)} label={`Assembly gerado com -${opt}`} />
        <button
          type="button"
          className="lw__btn lw__btn--primary"
          onClick={() => setRun(loopExits(vol, opt) ? 'saiu' : 'travado')}
        >
          Chega um byte pela serial (interrupção)
        </button>
        <p
          className={`lw__status ${run === 'saiu' ? 'lw__status--ok' : run === 'travado' ? 'lw__status--danger' : ''}`}
          aria-live="polite"
          data-resultado={run}
        >
          <span className="lw__status-dot" aria-hidden="true" />
          {run === 'esperando'
            ? 'O main está no laço, esperando.'
            : run === 'saiu'
              ? 'A interrupção pôs pronto = true e o main saiu do laço.'
              : 'A interrupção pôs pronto = true na RAM, mas o main continua preso no laço.'}
        </p>
        {run !== 'esperando' && <p className="lw__note">{explain(vol, opt)}</p>}
      </div>
    </section>
  );
}
