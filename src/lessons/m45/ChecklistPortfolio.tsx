/*
 * Lesson 45.6: checklist of a portfolio repository, grouped by who looks at
 * it and when.
 */
import { useId, useState } from 'react';
import { GRUPOS, ITENS, placar } from './portfolio';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m45.css';

export default function ChecklistPortfolio() {
  const titleId = useId();
  const [marcados, setMarcados] = useState<Set<string>>(() => new Set(['frase', 'commits']));
  const pl = placar(marcados);

  function alternar(id: string) {
    setMarcados((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  }

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Portfólio</p>
        <h3 className="lw__title" id={titleId}>
          O seu repositório passa no teste?
        </h3>
        <p className="lw__lead">
          Abra o repositório do seu parser (oficina 37.11) ou de outro projeto e marque o que ele já
          tem. Os itens estão na ordem em que as pessoas olham.
        </p>
      </div>
      <div className="lw__body">
        {GRUPOS.map((g) => (
          <fieldset key={g.id} className="lw__group">
            <legend className="lw__legend">
              {g.nome} ({pl.porGrupo[g.id].marcados} de {pl.porGrupo[g.id].total})
            </legend>
            <p className="lw__note">{g.quem}</p>
            <ul className="m45__checks">
              {ITENS.filter((i) => i.grupo === g.id).map((i) => (
                <li key={i.id}>
                  <label className="lw__check">
                    <input
                      type="checkbox"
                      checked={marcados.has(i.id)}
                      onChange={() => alternar(i.id)}
                    />
                    <span>
                      {i.texto}
                      <span className="m45__onde"> {i.porque}</span>
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          </fieldset>
        ))}
        <p
          className={`lw__status ${pl.pronto ? 'lw__status--ok' : 'lw__status--warn'}`}
          aria-live="polite"
          data-pronto={pl.pronto ? 'sim' : 'nao'}
        >
          <span className="lw__status-dot" aria-hidden="true" />
          {pl.pronto
            ? 'Pronto para ir no currículo. Os diferenciais são o que fazem alguém lembrar de você.'
            : pl.faltaNoTopo.length
              ? `Comece pelo topo: falta "${pl.faltaNoTopo[0]!.texto}".`
              : 'O topo está bom. Agora o que o engenheiro vê ao abrir o código: faltam pelo menos três itens desse grupo.'}
        </p>
      </div>
    </section>
  );
}
