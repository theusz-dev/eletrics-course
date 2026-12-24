/*
 * Lesson 24.2: the student reads the schematic by its net labels and marks
 * the parts that have an error.
 */
import { useId, useState } from 'react';
import { score, SHEET } from './erros';
import '../m00/widget.css';
import './m24.css';

export default function AcharErros() {
  const titleId = useId();
  const [marked, setMarked] = useState<ReadonlySet<string>>(new Set());
  const [checked, setChecked] = useState(false);
  const result = score(marked);
  const toggle = (ref: string) => {
    const next = new Set(marked);
    if (!next.delete(ref)) next.add(ref);
    setMarked(next);
    setChecked(false);
  };
  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Revisão de esquema</p>
        <h3 className="lw__title" id={titleId}>
          Ache os erros antes de desenhar a placa
        </h3>
        <p className="lw__lead">
          Cada cartão é um componente com os rótulos ligados aos pinos. Marque os que têm erro.
          Pinos com o mesmo rótulo estão ligados.
        </p>
      </div>
      <div className="lw__body">
        <ul className="esquema__grade">
          {SHEET.map((p) => {
            const on = marked.has(p.ref);
            return (
              <li key={p.ref} className="esquema__peca" data-on={on || undefined}>
                <label>
                  <input type="checkbox" checked={on} onChange={() => toggle(p.ref)} />
                  <strong>{p.ref}</strong> <span>{p.value}</span>
                </label>
                <dl>
                  {p.pins.map(([pin, net]) => (
                    <div key={pin}>
                      <dt>{pin}</dt>
                      <dd>{net}</dd>
                    </div>
                  ))}
                </dl>
                {checked && (on || p.wrong) && (
                  <p>
                    <strong>
                      {p.wrong ? (on ? 'Erro encontrado. ' : 'Faltou este. ') : 'Está certo. '}
                    </strong>
                    {p.why}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
        <button type="button" className="btn" onClick={() => setChecked(true)}>
          Conferir
        </button>
        <p role="status">
          {checked &&
            (result.solved
              ? 'Todos os erros encontrados. Esse esquema já pode virar placa.'
              : `${result.found} de ${result.total} erros encontrados, ${result.falseAlarms} marcação(ões) em peça certa.`)}
        </p>
      </div>
    </section>
  );
}
