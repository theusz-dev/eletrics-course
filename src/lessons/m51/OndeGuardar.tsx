/*
 * Lesson 51.4: five secrets of the door lock and six places to keep them.
 * Pick a place for each and see who could read it there and what a leak
 * would cost.
 */
import { useId, useState } from 'react';
import { LOCAIS, SEGREDOS, avaliar, type Local } from './chaves';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m51.css';

const NOTA = {
  melhor: { chip: 'baixo', texto: 'Melhor lugar' },
  aceitavel: { chip: 'medio', texto: 'Aceitável' },
  ruim: { chip: 'alto', texto: 'Lugar errado' },
} as const;

const ALCANCE = {
  um: 'Se vazar, afeta um aparelho',
  todos: 'Se vazar, afeta todos os aparelhos',
  nenhum: 'Pode ser pública',
} as const;

export default function OndeGuardar() {
  const titleId = useId();
  const [escolha, setEscolha] = useState<Record<string, Local | ''>>({});
  const melhores = SEGREDOS.filter((s) => {
    const l = escolha[s.id];
    return l && avaliar(s, l).nota === 'melhor';
  }).length;

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Guardar chaves</p>
        <h3 className="lw__title" id={titleId}>
          Onde mora cada segredo
        </h3>
        <p className="lw__lead">
          A fechadura tem um chip com eFuses e criptografia da flash, e um espaço na placa para um
          elemento seguro. Escolha o lugar de cada valor.
        </p>
      </div>
      <div className="lw__body">
        <ul className="m51__list">
          {SEGREDOS.map((s) => {
            const l = escolha[s.id] || undefined;
            const av = l ? avaliar(s, l) : undefined;
            const local = LOCAIS.find((x) => x.id === l);
            return (
              <li
                key={s.id}
                className={`m51__item ${av ? (av.nota === 'ruim' ? 'm51__item--danger' : 'm51__item--ok') : ''}`}
                data-segredo={s.id}
                data-nota={av?.nota ?? 'nenhuma'}
              >
                <div className="m51__item-head">
                  <span className="m51__item-title">{s.nome}</span>
                  <span className="m51__chip">{ALCANCE[s.alcance]}</span>
                </div>
                <p className="m51__meta">Para: {s.para}</p>
                <label className="lw__field">
                  <span className="lw__legend">Onde guardar: {s.nome}</span>
                  <select
                    value={l ?? ''}
                    onChange={(e) => setEscolha((x) => ({ ...x, [s.id]: e.target.value as Local }))}
                  >
                    <option value="">Escolha…</option>
                    {LOCAIS.map((x) => (
                      <option key={x.id} value={x.id}>
                        {x.nome}
                      </option>
                    ))}
                  </select>
                </label>
                {av && local && (
                  <>
                    <p>
                      <span className={`m51__chip m51__chip--${NOTA[av.nota].chip}`}>
                        {NOTA[av.nota].texto}
                      </span>{' '}
                      {av.texto}
                    </p>
                    <p className="m51__meta">
                      <strong>Quem consegue ler ali:</strong> {local.quemLe}
                    </p>
                    <p className="m51__meta">
                      <strong>Se vazar:</strong> {s.seVazar}
                    </p>
                  </>
                )}
              </li>
            );
          })}
        </ul>
        <p
          className={`lw__status ${melhores === SEGREDOS.length ? 'lw__status--ok' : ''}`}
          aria-live="polite"
          data-melhores={melhores}
        >
          <span className="lw__status-dot" aria-hidden="true" />
          {melhores} de {SEGREDOS.length} no melhor lugar.
        </p>
      </div>
    </section>
  );
}
