/*
 * Lesson 45.1: pick a role, mark what you already know, and see what is
 * missing and where in the course it is taught.
 */
import { useId, useState } from 'react';
import { CARGOS, HABILIDADES, cobertura } from './mercado';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m45.css';

export default function MapaDeHabilidades() {
  const titleId = useId();
  const [cargoId, setCargoId] = useState(CARGOS[0]!.id);
  const [sei, setSei] = useState<Set<string>>(() => new Set());
  const cargo = CARGOS.find((c) => c.id === cargoId)!;
  const cob = cobertura(cargo, sei);
  const lista = HABILIDADES.filter((h) => cargo.pede[h.id]);

  function alternar(id: string) {
    setSei((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  }

  const completo = cob.essenciais === cob.essenciaisTotal;

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Mercado</p>
        <h3 className="lw__title" id={titleId}>
          Mapa de habilidades por cargo
        </h3>
        <p className="lw__lead">
          Escolha um cargo e marque o que você já sabe fazer sem consultar. O mapa mostra o que
          falta e em que parte do curso está.
        </p>
      </div>
      <div className="lw__body">
        <label className="lw__field">
          <span className="lw__legend">Cargo</span>
          <select value={cargoId} onChange={(e) => setCargoId(e.target.value)}>
            {CARGOS.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nome}
              </option>
            ))}
          </select>
        </label>
        <p className="lw__note">{cargo.resumo}</p>
        <fieldset className="lw__group">
          <legend className="lw__legend">O que a vaga pede</legend>
          <ul className="m45__checks">
            {lista.map((h) => (
              <li key={h.id}>
                <label className="lw__check">
                  <input type="checkbox" checked={sei.has(h.id)} onChange={() => alternar(h.id)} />
                  <span>
                    {h.nome}{' '}
                    <span className={`m45__tag m45__tag--${cargo.pede[h.id]}`}>
                      {cargo.pede[h.id]}
                    </span>{' '}
                    <span className="m45__onde">{h.onde}</span>
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </fieldset>
        <div className="emb__tiles">
          <div className={`emb__tile ${completo ? 'emb__tile--ok' : 'emb__tile--warn'}`}>
            <span>Essenciais</span>
            <strong data-cobertura>
              {cob.essenciais} de {cob.essenciaisTotal}
            </strong>
          </div>
          <div className="emb__tile">
            <span>Diferenciais</span>
            <strong>
              {cob.diferenciais} de {cob.diferenciaisTotal}
            </strong>
          </div>
        </div>
        <p
          className={`lw__status ${completo ? 'lw__status--ok' : 'lw__status--warn'}`}
          aria-live="polite"
        >
          <span className="lw__status-dot" aria-hidden="true" />
          {completo
            ? 'Você cobre o essencial deste cargo. Agora os diferenciais e o portfólio (aula 45.6) fazem a diferença.'
            : `Próximo passo: ${cob.faltam[0]!.nome} (${cob.faltam[0]!.onde}).`}
        </p>
      </div>
    </section>
  );
}
