/*
 * Lesson 37.10: five programs with undefined behavior. Pick one and the
 * optimization level, and see what happens and which tool would catch it.
 */
import { useId, useState } from 'react';
import CodeListing from '../embarcados/CodeListing';
import { ARMADILHAS } from './indefinido';
import '../m00/widget.css';
import '../embarcados/embarcados.css';

export default function CincoArmadilhas() {
  const titleId = useId();
  const [id, setId] = useState(ARMADILHAS[0]!.id);
  const [opt, setOpt] = useState<'O0' | 'O2'>('O0');
  const [pegar, setPegar] = useState(false);
  const a = ARMADILHAS.find((x) => x.id === id)!;

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Comportamento indefinido</p>
        <h3 className="lw__title" id={titleId}>
          Cinco programas que passam no teste de bancada
        </h3>
        <p className="lw__lead">
          Cada um compila sem erro. Escolha um, rode com e sem otimização e descubra qual ferramenta
          o teria denunciado antes de gravar.
        </p>
      </div>
      <div className="lw__body">
        <div className="lw__controls lw__controls--cols">
          <label className="lw__field">
            <span className="lw__legend">Programa</span>
            <select
              value={id}
              onChange={(e) => {
                setId(e.target.value);
                setPegar(false);
              }}
            >
              {ARMADILHAS.map((x, i) => (
                <option key={x.id} value={x.id}>
                  {i + 1}. {x.titulo}
                </option>
              ))}
            </select>
          </label>
          <label className="lw__field">
            <span className="lw__legend">Otimização</span>
            <select value={opt} onChange={(e) => setOpt(e.target.value as 'O0' | 'O2')}>
              <option value="O0">-O0 (depuração)</option>
              <option value="O2">-O2 (produção)</option>
            </select>
          </label>
        </div>
        <CodeListing code={a.codigo} label={a.titulo} bad={pegar ? [a.linha] : []} />
        <p
          className={`lw__status ${opt === 'O2' && a.quebraNoRelease ? 'lw__status--danger' : 'lw__status--warn'}`}
          aria-live="polite"
          data-resultado
        >
          <span className="lw__status-dot" aria-hidden="true" />
          {opt === 'O0' ? a.O0 : a.O2}
        </p>
        <button type="button" className="lw__btn lw__btn--primary" onClick={() => setPegar(true)}>
          Quem teria pegado?
        </button>
        {pegar && (
          <div className="emb__reg" aria-live="polite">
            <p className="lw__note">
              <strong>{a.pega}.</strong>
            </p>
            <p className="emb__mono emb__scroll" style={{ fontSize: '0.8125rem' }} data-mensagem>
              {a.mensagem}
            </p>
            <p className="lw__note">
              <strong>Conserto:</strong> <code>{a.conserto}</code>
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
