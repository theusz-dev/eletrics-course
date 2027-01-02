/*
 * Lesson 45.4: review a firmware pull request. Click the lines where you
 * would leave a comment; then reveal the review and compare.
 */
import { useId, useState } from 'react';
import { DIFF, PROBLEMAS, avaliar, clicavel } from './revisao';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m45.css';

const SINAL = { igual: ' ', mais: '+', menos: '-', arquivo: '', trecho: '' } as const;

export default function RevisaoDePr() {
  const titleId = useId();
  const [marcadas, setMarcadas] = useState<Set<number>>(() => new Set());
  const [revelar, setRevelar] = useState(false);
  const r = avaliar(marcadas);

  function alternar(i: number) {
    setMarcadas((s) => {
      const n = new Set(s);
      if (n.has(i)) n.delete(i);
      else n.add(i);
      return n;
    });
  }

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Revisão de código</p>
        <h3 className="lw__title" id={titleId}>
          Revise o pull request do colega
        </h3>
        <p className="lw__lead">
          “Adiciona média do sensor de temperatura pelo ADC.” O CI passou. Clique nas linhas em que
          você deixaria um comentário. Há quatro problemas que não podem ir para a placa.
        </p>
      </div>
      <div className="lw__body">
        <div className="m45__diff" role="group" aria-label="Diferenças do pull request">
          {DIFF.map((l, i) => {
            if (l.tipo === 'arquivo')
              return (
                <p key={i} className="m45__diff-file">
                  {l.texto}
                </p>
              );
            if (l.tipo === 'trecho')
              return (
                <p key={i} className="m45__diff-hunk">
                  {l.texto}
                </p>
              );
            const marcada = marcadas.has(i);
            const estado = !revelar
              ? ''
              : l.problema
                ? ' m45__diff-line--bug'
                : marcada
                  ? ' m45__diff-line--falso'
                  : '';
            const texto = `${SINAL[l.tipo]} ${l.texto}`;
            if (!clicavel(l))
              return (
                <p key={i} className={`m45__diff-line m45__diff-line--${l.tipo}`}>
                  {texto}
                </p>
              );
            return (
              <button
                key={i}
                type="button"
                className={`m45__diff-line m45__diff-line--${l.tipo}${marcada ? ' m45__diff-line--marcada' : ''}${estado}`}
                aria-pressed={marcada}
                onClick={() => alternar(i)}
              >
                {texto}
              </button>
            );
          })}
        </div>
        <div className="emb__tiles">
          <div className="emb__tile">
            <span>Linhas marcadas</span>
            <strong>{marcadas.size}</strong>
          </div>
          {revelar && (
            <>
              <div
                className={`emb__tile ${r.encontrados.length === PROBLEMAS.length ? 'emb__tile--ok' : 'emb__tile--warn'}`}
              >
                <span>Problemas achados</span>
                <strong data-achados={r.encontrados.length}>
                  {r.encontrados.length} de {PROBLEMAS.length}
                </strong>
              </div>
              <div className={`emb__tile ${r.falsos ? 'emb__tile--warn' : 'emb__tile--ok'}`}>
                <span>Marcadas sem problema</span>
                <strong>{r.falsos}</strong>
              </div>
            </>
          )}
        </div>
        <button
          type="button"
          className="lw__btn lw__btn--primary"
          onClick={() => setRevelar((v) => !v)}
        >
          {revelar ? 'Esconder a revisão' : 'Enviar a revisão'}
        </button>
        {revelar && (
          <ul className="m45__review" aria-live="polite">
            {PROBLEMAS.map((p) => {
              const achou = r.encontrados.includes(p.id);
              return (
                <li key={p.id} className={achou ? 'm45__review--ok' : 'm45__review--miss'}>
                  <strong>
                    {achou ? '✓' : '✗'} {p.titulo}
                  </strong>
                  <span>{p.comentario}</span>
                </li>
              );
            })}
            {[...marcadas]
              .filter((i) => !DIFF[i]!.problema && DIFF[i]!.nota)
              .map((i) => (
                <li key={`n${i}`} className="m45__review--note">
                  <strong>
                    <code>{DIFF[i]!.texto.trim()}</code>
                  </strong>
                  <span>{DIFF[i]!.nota}</span>
                </li>
              ))}
          </ul>
        )}
      </div>
    </section>
  );
}
