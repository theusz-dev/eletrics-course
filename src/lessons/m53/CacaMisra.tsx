/*
 * Lesson 53.3: click the lines that break MISRA C rules, then check the
 * answer and see the corrected function.
 */
import { useId, useState } from 'react';
import CodeListing from '../embarcados/CodeListing';
import { tokenize } from '../embarcados/realce';
import { CODIGO, CORRIGIDO, conferir, LINHAS_CERTAS, VIOLACOES } from './misra';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m53.css';

export default function CacaMisra() {
  const titleId = useId();
  const [marcadas, setMarcadas] = useState<Set<number>>(new Set());
  const [conferido, setConferido] = useState(false);
  const [corrigido, setCorrigido] = useState(false);
  const linhas = CODIGO.split('\n');
  const r = conferir(marcadas);

  const cores = tokenize(linhas);

  function alternar(n: number) {
    setConferido(false);
    setMarcadas((s) => {
      const x = new Set(s);
      if (x.has(n)) x.delete(n);
      else x.add(n);
      return x;
    });
  }

  function classe(n: number): string | undefined {
    if (!conferido) return undefined;
    const viola = VIOLACOES.some((v) => v.linha === n);
    if (viola && marcadas.has(n)) return 'm53--ok';
    if (viola) return 'm53--miss';
    return undefined;
  }

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">MISRA C</p>
        <h3 className="lw__title" id={titleId}>
          Seis violações numa função de 22 linhas
        </h3>
        <p className="lw__lead">
          A função compila sem aviso no GCC com as opções padrão. Toque nas linhas que quebram
          alguma regra do MISRA C e confira.
        </p>
      </div>
      <div className="lw__body">
        <pre className="emb__code m53__code" role="group" aria-label="Função energia_media">
          <code>
            {linhas.map((l, i) => {
              const n = i + 1;
              if (!l.trim())
                return (
                  <span key={n} className="emb__line">
                    {' '}
                  </span>
                );
              return (
                <button
                  key={n}
                  type="button"
                  aria-pressed={marcadas.has(n)}
                  className={classe(n)}
                  data-line={n}
                  onClick={() => alternar(n)}
                >
                  <span className="m53__n" aria-hidden="true">
                    {n}
                  </span>
                  {cores[i]!.map((t, k) => (
                    <span key={k} className={`emb__tk-${t.kind}`}>
                      {t.text}
                    </span>
                  ))}
                </button>
              );
            })}
          </code>
        </pre>
        <p className="lw__note">Linhas marcadas: {marcadas.size}</p>
        <div className="emb__tabs">
          <button
            type="button"
            className="lw__btn lw__btn--primary"
            onClick={() => setConferido(true)}
          >
            Conferir
          </button>
          <button type="button" className="lw__btn" onClick={() => setCorrigido((c) => !c)}>
            {corrigido ? 'Esconder a versão corrigida' : 'Ver a versão corrigida'}
          </button>
        </div>
        {conferido && (
          <div className="emb__reg" aria-live="polite">
            <p
              className={`lw__status ${r.faltando.length === 0 && r.alarmesFalsos.length === 0 ? 'lw__status--ok' : 'lw__status--warn'}`}
              data-achadas={r.achadas.length}
            >
              <span className="lw__status-dot" aria-hidden="true" />
              Você achou {r.achadas.length} de {VIOLACOES.length}
              {r.alarmesFalsos.length > 0
                ? ` e marcou ${r.alarmesFalsos.length} linha(s) sem violação`
                : ''}
              .
            </p>
            <ul className="emb__reg">
              {VIOLACOES.map((v) => (
                <li key={v.linha} className="lw__note" data-violacao={v.linha}>
                  <strong>
                    Linha {v.linha}, {v.regra} ({v.categoria}):
                  </strong>{' '}
                  {marcadas.has(v.linha) ? '' : '(faltou) '}
                  {v.resumo}. {v.porque}
                </li>
              ))}
              {r.alarmesFalsos.map((l) => (
                <li key={`f${l}`} className="lw__note">
                  <strong>Linha {l}, sem violação:</strong>{' '}
                  {LINHAS_CERTAS[l] ?? 'Nada de errado aqui pelas regras do MISRA.'}
                </li>
              ))}
            </ul>
          </div>
        )}
        {corrigido && <CodeListing code={CORRIGIDO} label="Função corrigida" />}
      </div>
    </section>
  );
}
