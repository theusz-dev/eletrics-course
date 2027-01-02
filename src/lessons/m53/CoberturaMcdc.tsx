/*
 * Lesson 53.4: pick tests from the truth table of one decision and watch
 * statement, decision, condition and MC/DC coverage. The buggy version
 * forgot a `!`; see which sets of tests notice.
 */
import { useId, useState } from 'react';
import CodeListing from '../embarcados/CodeListing';
import {
  CODIGO,
  cobertura,
  comDefeito,
  CONDICOES,
  esperado,
  LINHA_CORPO,
  LINHA_IF,
  linha,
  PRESETS,
  TODAS,
} from './cobertura';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m53.css';

const pct = (a: number, b: number) => `${Math.round((100 * a) / b)} %`;
const v = (b: boolean) => (b ? '1' : '0');

export default function CoberturaMcdc() {
  const titleId = useId();
  const [testes, setTestes] = useState<number[]>([4]);
  const c = cobertura(testes);
  const on = testes.length === 0 ? [] : c.instrucoes === 2 ? [LINHA_IF, LINHA_CORPO] : [LINHA_IF];

  function alternar(i: number) {
    setTestes((t) => (t.includes(i) ? t.filter((x) => x !== i) : [...t, i].sort()));
  }

  const tiles: [string, string, number, number][] = [
    ['Instruções', 'instrucoes', c.instrucoes, 2],
    ['Decisões', 'decisoes', c.decisoes, 2],
    ['Condições', 'condicoes', c.condicoes, 6],
    ['MC/DC', 'mcdc', c.mcdc, 3],
  ];

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Cobertura de testes</p>
        <h3 className="lw__title" id={titleId}>
          100 % das linhas não é 100 % testado
        </h3>
        <p className="lw__lead">
          Escolha quais das oito combinações de entrada viram testes. Os números mostram o que cada
          critério de cobertura enxerga, e se os testes pegam a versão que esqueceu o <code>!</code>
          .
        </p>
      </div>
      <div className="lw__body">
        <CodeListing code={CODIGO} label="Função proteger" on={on} />
        <div className="emb__tabs" role="group" aria-label="Conjuntos prontos">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              className="lw__btn"
              aria-pressed={
                p.testes.length === testes.length && p.testes.every((t) => testes.includes(t))
              }
              onClick={() => setTestes([...p.testes].sort())}
            >
              {p.nome}
            </button>
          ))}
        </div>
        <div
          className="emb__scroll m53__tabela"
          tabIndex={0}
          role="region"
          aria-label="Tabela verdade"
        >
          <table className="emb__table">
            <thead>
              <tr>
                <th scope="col">Teste</th>
                {CONDICOES.map((n) => (
                  <th key={n} scope="col">
                    <code>{n}</code>
                  </th>
                ))}
                <th scope="col">Esperado</th>
                <th scope="col">Com defeito</th>
              </tr>
            </thead>
            <tbody>
              {TODAS.map((i) => {
                const l = linha(i);
                const revela = esperado(l) !== comDefeito(l);
                return (
                  <tr key={i} data-certo={testes.includes(i) && revela ? 'nao' : undefined}>
                    <td>
                      <label className="lw__check">
                        <input
                          type="checkbox"
                          checked={testes.includes(i)}
                          onChange={() => alternar(i)}
                          aria-label={`Teste ${l.map(v).join(' ')}`}
                        />
                        {i}
                      </label>
                    </td>
                    {l.map((b, k) => (
                      <td key={k} className="emb__num">
                        {v(b)}
                      </td>
                    ))}
                    <td>{esperado(l) ? 'abre o relé' : 'não abre'}</td>
                    <td>{comDefeito(l) ? 'abre o relé' : 'não abre'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="emb__tiles">
          {tiles.map(([nome, id, a, b]) => (
            <div key={id} className={`emb__tile ${a === b ? 'emb__tile--ok' : 'emb__tile--warn'}`}>
              <span>{nome}</span>
              <strong data-cobertura={id}>{pct(a, b)}</strong>
            </div>
          ))}
        </div>
        <ul className="emb__reg">
          {c.pares.map((p, k) => (
            <li key={k} className="lw__note">
              <code>{CONDICOES[k]}</code>:{' '}
              {p
                ? `mostrada pelos testes ${p.a} e ${p.b}, que só diferem nela e dão resultados diferentes.`
                : 'ainda não há dois testes que mostrem que ela muda o resultado sozinha.'}
            </li>
          ))}
        </ul>
        <p
          className={`lw__status ${c.revelam.length ? 'lw__status--ok' : 'lw__status--danger'}`}
          aria-live="polite"
          data-defeito={c.revelam.length ? 'encontrado' : 'escondido'}
        >
          <span className="lw__status-dot" aria-hidden="true" />
          {testes.length === 0
            ? 'Nenhum teste escolhido.'
            : c.revelam.length
              ? `O teste ${c.revelam[0]} falha na versão com defeito: o bug foi pego.`
              : 'Todos os testes passam também na versão com defeito: o bug iria para o produto.'}
        </p>
      </div>
    </section>
  );
}
