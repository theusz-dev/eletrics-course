/*
 * Lesson 41.3: a hierarchical state machine of a coffee machine. The active
 * path is highlighted; each event shows the exit and entry actions it runs.
 */
import { useId, useState } from 'react';
import { CAFE, CAFE_EVENTS, dispatch, path, start, type CafeEvent } from './hsm';
import Palco from '../embarcados/Palco';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m41.css';

function StateBox({ id, active }: { id: string; active: string[] }) {
  const s = CAFE.states[id]!;
  const kids = Object.values(CAFE.states).filter((k) => k.parent === id);
  const on = active.includes(id);
  return (
    <div
      className={`m41__state ${on ? 'm41__state--on' : ''}`}
      data-estado={id}
      data-ativo={on ? 'sim' : 'nao'}
    >
      {s.label}
      {on && <span className="lw__sr"> (ativo)</span>}
      {kids.length > 0 && (
        <div className="m41__nest">
          {kids.map((k) => (
            <StateBox key={k.id} id={k.id} active={active} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function MaquinaDeCafe({ poster }: { poster?: string }) {
  const titleId = useId();
  const [init] = useState(() => start(CAFE));
  const [leaf, setLeaf] = useState(init.leaf);
  const [copo, setCopo] = useState(true);
  const [log, setLog] = useState<string[]>(['Máquina desligada.']);
  const active = path(CAFE, leaf);
  function fire(ev: CafeEvent, label: string) {
    const r = dispatch(CAFE, leaf, ev, { copo });
    setLeaf(r.leaf);
    setLog((l) =>
      [
        ...l,
        `> ${label}${r.handledBy && !r.ignored ? ` (tratado por ${CAFE.states[r.handledBy]!.label})` : ''}`,
        ...r.log.map((x) => `  ${x}`),
      ].slice(-40),
    );
  }
  const roots = Object.values(CAFE.states).filter((s) => !s.parent);
  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Máquina de estados hierárquica</p>
        <h3 className="lw__title" id={titleId}>
          Uma máquina de café com estados dentro de estados
        </h3>
        <p className="lw__lead">
          Mande eventos e acompanhe o caminho ativo. Repare em quem trata cada evento e nas ações de
          saída e de entrada que rodam em cada transição.
        </p>
      </div>
      <div className="lw__body">
        <Palco
          part="coffee-machine"
          props={{ state: leaf, cup: copo }}
          label="A máquina de café"
          description={`Máquina de café no estado ${CAFE.states[leaf]!.label}, ${copo ? 'com' : 'sem'} a xícara no lugar.`}
          poster={poster}
          height={420}
        />
        <div className="m41__cols">
          <div className="m41__card" aria-label="Estados">
            {roots.map((r) => (
              <StateBox key={r.id} id={r.id} active={active} />
            ))}
          </div>
          <div className="m41__card">
            <div className="emb__tabs" role="group" aria-label="Eventos">
              {CAFE_EVENTS.map((e) => (
                <button
                  key={e.id}
                  type="button"
                  className="lw__btn"
                  onClick={() => fire(e.id, e.label)}
                >
                  {e.label}
                </button>
              ))}
            </div>
            <label className="lw__check">
              <input type="checkbox" checked={copo} onChange={(e) => setCopo(e.target.checked)} />
              Copo no lugar (a guarda do botão de café)
            </label>
            <p className="lw__note" aria-live="polite" data-folha={leaf}>
              Estado ativo: <strong>{active.map((s) => CAFE.states[s]!.label).join(' › ')}</strong>
            </p>
            <pre className="m41__log" tabIndex={0} aria-label="Registro das ações" data-log>
              {log.join('\n')}
            </pre>
          </div>
        </div>
      </div>
    </section>
  );
}
