/*
 * Lesson 53.2: classify five automotive hazards with severity, exposure and
 * controllability, and compare the resulting ASIL with a reference.
 */
import { useId, useState } from 'react';
import { asil, CONTROLABILIDADE, EXPOSICAO, PERIGOS, SEVERIDADE } from './risco';
import '../m00/widget.css';
import '../embarcados/embarcados.css';

type Sec = { s: number; e: number; c: number };

export default function ClassificarRisco() {
  const titleId = useId();
  const [k, setK] = useState(0);
  const [resp, setResp] = useState<Record<string, Sec>>({});
  const [mostrar, setMostrar] = useState<Record<string, boolean>>({});
  const p = PERIGOS[k]!;
  const r = resp[p.id] ?? { s: 1, e: 1, c: 1 };
  const meu = asil(r.s, r.e, r.c);
  const ref = asil(p.s, p.e, p.c);
  const set = (campo: keyof Sec, v: number) =>
    setResp((x) => ({ ...x, [p.id]: { ...r, [campo]: v } }));

  const campos: [keyof Sec, string, { v: number; texto: string }[]][] = [
    ['s', 'Severidade', SEVERIDADE],
    ['e', 'Exposição', EXPOSICAO],
    ['c', 'Controlabilidade', CONTROLABILIDADE],
  ];

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">ISO 26262</p>
        <h3 className="lw__title" id={titleId}>
          Classifique o risco de cinco funções
        </h3>
        <p className="lw__lead">
          Para cada perigo, escolha a severidade, a exposição e a controlabilidade. O ASIL sai da
          combinação das três.
        </p>
      </div>
      <div className="lw__body">
        <div className="emb__tabs" role="group" aria-label="Função">
          {PERIGOS.map((x, i) => (
            <button
              key={x.id}
              type="button"
              className="lw__btn"
              aria-pressed={i === k}
              onClick={() => setK(i)}
            >
              {x.funcao}
            </button>
          ))}
        </div>
        <p className="lw__note">
          <strong>Perigo:</strong> {p.perigo}.
        </p>
        <div className="lw__controls lw__controls--cols">
          {campos.map(([campo, nome, opcoes]) => (
            <label key={campo} className="lw__field">
              <span className="lw__legend">{nome}</span>
              <select value={r[campo]} onChange={(e) => set(campo, Number(e.target.value))}>
                {opcoes.map((o) => (
                  <option key={o.v} value={o.v}>
                    {o.texto}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
        <div className="emb__tiles">
          <div className="emb__tile">
            <span>S + E + C</span>
            <strong>{r.s === 0 || r.e === 0 || r.c === 0 ? 'classe 0' : r.s + r.e + r.c}</strong>
          </div>
          <div
            className={`emb__tile ${meu === 'D' || meu === 'C' ? 'emb__tile--danger' : meu === 'QM' ? '' : 'emb__tile--warn'}`}
          >
            <span>Sua classificação</span>
            <strong data-asil>{meu === 'QM' ? 'QM' : `ASIL ${meu}`}</strong>
          </div>
        </div>
        <button
          type="button"
          className="lw__btn"
          onClick={() => setMostrar((m) => ({ ...m, [p.id]: true }))}
        >
          Comparar com a referência
        </button>
        {mostrar[p.id] && (
          <p
            className={`lw__status ${meu === ref ? 'lw__status--ok' : 'lw__status--warn'}`}
            aria-live="polite"
            data-referencia={ref}
          >
            <span className="lw__status-dot" aria-hidden="true" />
            Referência: S{p.s}, E{p.e}, C{p.c}, {ref === 'QM' ? 'QM' : `ASIL ${ref}`}. {p.porque}
            {meu !== ref &&
              ' Se você pensou diferente, tudo bem: o que conta numa análise real é registrar o porquê e revisar em equipe.'}
          </p>
        )}
      </div>
    </section>
  );
}
