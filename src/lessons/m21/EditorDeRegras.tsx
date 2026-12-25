/*
 * Lesson 21.3: build a rule (when, if, then), change the house and fire
 * events. Logic in regras.ts. `<EditorDeRegras client:visible />`.
 */
import { useId, useState } from 'react';
import {
  ACOES,
  CONDICOES,
  GATILHOS,
  avaliar,
  yaml,
  type Acao,
  type Condicao,
  type Gatilho,
  type Mundo,
  type Regra,
} from './regras';
import '../m00/widget.css';
import './m21.css';

export default function EditorDeRegras() {
  const id = useId();
  const [regra, setRegra] = useState<Regra>({ quando: 'presenca', se: [], entao: 'acender' });
  const [mundo, setMundo] = useState<Mundo>({ hora: 12, alguemEmCasa: true, luz: false });
  const [resposta, setResposta] = useState('Dispare um evento para testar a regra.');

  const disparar = (evento: Gatilho) => {
    const r = avaliar(regra, evento, mundo);
    setResposta(r.explicacao);
    if (r.disparou && regra.entao === 'acender') setMundo((m) => ({ ...m, luz: true }));
  };

  return (
    <section
      className="lw m21 breakout"
      data-luz={mundo.luz ? 'acesa' : 'apagada'}
      aria-labelledby={`${id}-titulo`}
    >
      <header className="lw__head">
        <p className="lw__kicker">Explore</p>
        <h3 id={`${id}-titulo`} className="lw__title">
          Editor de regras
        </h3>
        <p className="lw__lead">Monte a regra, ajuste a casa e dispare os eventos.</p>
      </header>
      <div className="lw__body">
        <label className="lw__field">
          <span>Quando</span>
          <select
            value={regra.quando}
            onChange={(e) => setRegra((r) => ({ ...r, quando: e.target.value as Gatilho }))}
          >
            {Object.entries(GATILHOS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
        <fieldset className="lw__group">
          <legend className="lw__legend">Só se</legend>
          {(Object.keys(CONDICOES) as Condicao[]).map((c) => (
            <label key={c} className="lw__check">
              <input
                type="checkbox"
                checked={regra.se.includes(c)}
                onChange={(e) =>
                  setRegra((r) => ({
                    ...r,
                    se: e.target.checked ? [...r.se, c] : r.se.filter((x) => x !== c),
                  }))
                }
              />
              <span>{CONDICOES[c]}</span>
            </label>
          ))}
        </fieldset>
        <label className="lw__field">
          <span>Então</span>
          <select
            value={regra.entao}
            onChange={(e) => setRegra((r) => ({ ...r, entao: e.target.value as Acao }))}
          >
            {Object.entries(ACOES).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>

        <div className="lw__controls">
          <label className="lw__range">
            <span className="lw__range-head">
              <span>Hora do dia</span>
              <strong>{mundo.hora}h</strong>
            </span>
            <input
              type="range"
              min={0}
              max={23}
              value={mundo.hora}
              onChange={(e) => setMundo((m) => ({ ...m, hora: Number(e.target.value) }))}
            />
          </label>
          <label className="lw__check">
            <input
              type="checkbox"
              checked={mundo.alguemEmCasa}
              onChange={(e) => setMundo((m) => ({ ...m, alguemEmCasa: e.target.checked }))}
            />
            <span>Há alguém em casa</span>
          </label>
          <label className="lw__check">
            <input
              type="checkbox"
              checked={mundo.luz}
              onChange={(e) => setMundo((m) => ({ ...m, luz: e.target.checked }))}
            />
            <span>Luz da sala acesa</span>
          </label>
        </div>

        <div className="m21__row">
          {(Object.keys(GATILHOS) as Gatilho[]).map((g) => (
            <button key={g} type="button" className="lw__btn" onClick={() => disparar(g)}>
              {GATILHOS[g]}
            </button>
          ))}
        </div>
        <p className="lw__status" role="status">
          {resposta}
        </p>
        <div className="lw__output">
          <p className="lw__value-label">A mesma regra em YAML, no Home Assistant</p>
          <pre className="m21__code" tabIndex={0} aria-label="Regra em YAML">
            <code>{yaml(regra)}</code>
          </pre>
        </div>
      </div>
    </section>
  );
}
