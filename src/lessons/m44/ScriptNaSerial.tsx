/*
 * Lesson 44.2: a pyserial script against the parser of lesson 37.11. Choose
 * the timeout, the way the board behaves and which version of the script
 * runs; read the timeline of what went over the wire and what was printed.
 */
import { useId, useMemo, useState } from 'react';
import CodeListing from '../embarcados/CodeListing';
import LogView from './LogView';
import {
  CENARIOS,
  COMANDOS_PADRAO,
  rodar,
  scriptRobusto,
  scriptSimples,
  TIMEOUTS,
  type Cenario,
  type Resultado,
  type Timeout,
} from './serial';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m44.css';

const VEREDITO: Record<Resultado, { tom: 'ok' | 'warn' | 'danger'; texto: string }> = {
  certo: { tom: 'ok', texto: 'Cada comando recebeu a própria resposta.' },
  dessincronizado: {
    tom: 'danger',
    texto:
      'Respostas trocadas: algum comando recebeu a resposta de outro. O script não percebeu nada.',
  },
  vazio: {
    tom: 'warn',
    texto: "Respostas vazias (''). O script terminou como se tudo estivesse bem.",
  },
  travado: {
    tom: 'danger',
    texto: 'O script ficou parado para sempre no readline(). Só um Ctrl+C tira ele dali.',
  },
  excecao: {
    tom: 'danger',
    texto: 'O script morreu com uma exceção no meio do teste, sem tentar de novo.',
  },
  desistiu: {
    tom: 'warn',
    texto:
      'O script tentou 3 vezes, desistiu e disse exatamente qual comando ficou sem resposta. Esse é o comportamento certo para uma placa travada.',
  },
};

export default function ScriptNaSerial() {
  const titleId = useId();
  const [timeout, setTimeoutVal] = useState<Timeout>(1000);
  const [cenario, setCenario] = useState<Cenario>('normal');
  const [robusto, setRobusto] = useState(false);
  const [texto, setTexto] = useState(COMANDOS_PADRAO.join('\n'));

  const comandos = useMemo(
    () =>
      texto
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean)
        .slice(0, 8),
    [texto],
  );
  const r = useMemo(
    () => rodar(comandos, timeout, cenario, robusto),
    [comandos, timeout, cenario, robusto],
  );
  const v = VEREDITO[r.resultado];

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">pyserial</p>
        <h3 className="lw__title" id={titleId}>
          O script que conversa com a placa
        </h3>
        <p className="lw__lead">
          O script manda cada comando ao parser da aula 37.11 e lê a resposta. Mude o tempo limite e
          o jeito da placa se comportar, e veja o que passa pelo fio, com o tempo em milissegundos.
        </p>
      </div>
      <div className="lw__body">
        <div className="lw__controls lw__controls--cols">
          <label className="lw__field">
            <span className="lw__legend">timeout do Serial()</span>
            <select
              value={timeout === null ? 'none' : String(timeout)}
              onChange={(e) =>
                setTimeoutVal(
                  e.target.value === 'none' ? null : (Number(e.target.value) as Timeout),
                )
              }
            >
              {TIMEOUTS.map((t) => (
                <option key={String(t.valor)} value={t.valor === null ? 'none' : t.valor}>
                  {t.rotulo}
                </option>
              ))}
            </select>
          </label>
          <label className="lw__field">
            <span className="lw__legend">A placa</span>
            <select value={cenario} onChange={(e) => setCenario(e.target.value as Cenario)}>
              {CENARIOS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nome}
                </option>
              ))}
            </select>
          </label>
        </div>
        <p className="lw__note">{CENARIOS.find((c) => c.id === cenario)!.descricao}</p>
        <label className="lw__check">
          <input type="checkbox" checked={robusto} onChange={(e) => setRobusto(e.target.checked)} />
          Usar a versão robusta do script (confere, limpa, tenta de novo e reconecta)
        </label>
        <label className="lw__field">
          <span className="lw__legend">Comandos (um por linha, até 8)</span>
          <textarea
            value={texto}
            rows={5}
            onChange={(e) => setTexto(e.target.value)}
            spellCheck={false}
            className="m44__textarea"
          />
        </label>
        <LogView
          label="Linha do tempo da serial"
          lines={r.eventos.map((e) => ({
            kind: e.kind,
            text: `${String(e.t).padStart(5)} ms  ${e.text}`,
          }))}
        />
        <div className="emb__scroll" tabIndex={0} aria-label="Respostas comparadas">
          <table className="emb__table">
            <thead>
              <tr>
                <th>Comando</th>
                <th>O script imprimiu</th>
                <th>Devia ser</th>
              </tr>
            </thead>
            <tbody>
              {comandos.map((c, i) => {
                const got = r.respostas[i];
                return (
                  <tr key={i}>
                    <td className="emb__mono">{c}</td>
                    <td className="emb__mono">
                      {got === undefined ? '(não chegou aqui)' : `'${got}'`}
                      {got !== undefined && got !== r.esperadas[i] ? ' ✗' : ''}
                    </td>
                    <td className="emb__mono">'{r.esperadas[i]}'</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p
          className={`lw__status lw__status--${v.tom}`}
          aria-live="polite"
          data-resultado={r.resultado}
        >
          <span className="lw__status-dot" aria-hidden="true" />
          {v.texto}
        </p>
        <CodeListing
          code={(robusto ? scriptRobusto : scriptSimples)(
            timeout === null ? 'None' : String(timeout / 1000),
          )}
          label={robusto ? 'Script robusto' : 'Script simples'}
        />
      </div>
    </section>
  );
}
