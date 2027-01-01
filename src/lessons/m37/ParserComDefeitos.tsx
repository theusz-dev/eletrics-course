/*
 * Lesson 37.11: seven boards running the workshop parser, each with one
 * classic bug. Talk to each board through the serial terminal and pick the
 * diagnosis.
 */
import { useId, useMemo, useState } from 'react';
import SerialTerminal, { type TermLine } from '../embarcados/SerialTerminal';
import { CASOS, placaNova, tratarLinha, type Defeito, type Placa } from './parser';
import '../m00/widget.css';
import '../embarcados/embarcados.css';

/** Fixed shuffle so the right answer is not always first (and SSR matches). */
const ORDEM = [
  [1, 0, 2],
  [2, 1, 0],
  [0, 2, 1],
  [1, 2, 0],
  [2, 0, 1],
  [0, 1, 2],
  [1, 0, 2],
];

export default function ParserComDefeitos() {
  const titleId = useId();
  const [k, setK] = useState(-1);
  const [placa, setPlaca] = useState<Placa>(placaNova);
  const [resposta, setResposta] = useState<Record<number, number>>({});
  const caso = k >= 0 ? CASOS[k] : undefined;
  const defeito: Defeito = caso?.defeito ?? 'nenhum';
  const opcoes = useMemo(() => (caso ? ORDEM[k]!.map((i) => caso.opcoes[i]!) : []), [caso, k]);

  function onLine(line: string): TermLine[] {
    const s = tratarLinha(line, placa, defeito, caso?.crlf);
    setPlaca(s.placa);
    return s.linhas;
  }

  const escolhida = resposta[k];
  const acertos = CASOS.filter((_, i) => {
    const r = resposta[i];
    return r !== undefined && ORDEM[i]![r] === 0;
  }).length;

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Oficina</p>
        <h3 className="lw__title" id={titleId}>
          Sete parsers com defeito
        </h3>
        <p className="lw__lead">
          A versão certa e sete placas de colegas, cada uma com um bug clássico. Converse com a
          placa pelo terminal, reproduza a queixa e diga qual é o defeito.
        </p>
      </div>
      <div className="lw__body">
        <label className="lw__field">
          <span className="lw__legend">Placa</span>
          <select
            value={k}
            onChange={(e) => {
              setK(Number(e.target.value));
              setPlaca(placaNova());
            }}
          >
            <option value={-1}>Versão de referência (sem defeito)</option>
            {CASOS.map((c, i) => (
              <option key={c.placa} value={i}>
                Placa {c.placa}
                {resposta[i] !== undefined ? (ORDEM[i]![resposta[i]!] === 0 ? ' ✓' : ' ✗') : ''}
              </option>
            ))}
          </select>
        </label>
        {caso && (
          <p className="lw__note" data-queixa>
            <strong>Queixa:</strong> {caso.queixa}
            {caso.crlf ? ' (Este terminal manda \\r\\n no fim de cada linha.)' : ''}
          </p>
        )}
        <SerialTerminal
          label={`Terminal serial da ${caso ? `placa ${caso.placa}` : 'versão de referência'}`}
          resetKey={String(k)}
          onLine={onLine}
          intro={[{ kind: 'sys', text: 'Parser pronto. Digite AJUDA.' }]}
          placeholder="Ex.: LIGA 1"
        />
        {caso && (
          <fieldset className="lw__group">
            <legend className="lw__legend">Qual é o defeito?</legend>
            <div className="lw__choices lw__choices--stack">
              {opcoes.map((o, i) => (
                <label key={i} className="lw__choice">
                  <input
                    type="radio"
                    name={`defeito-${k}`}
                    checked={escolhida === i}
                    onChange={() => setResposta((r) => ({ ...r, [k]: i }))}
                  />
                  {o.texto}
                </label>
              ))}
            </div>
          </fieldset>
        )}
        {caso && escolhida !== undefined && (
          <p
            className={`lw__status ${opcoes[escolhida]!.certo ? 'lw__status--ok' : 'lw__status--danger'}`}
            aria-live="polite"
            data-diagnostico={opcoes[escolhida]!.certo ? 'certo' : 'errado'}
          >
            <span className="lw__status-dot" aria-hidden="true" />
            {opcoes[escolhida]!.certo ? 'Isso. ' : 'Ainda não. '}
            {opcoes[escolhida]!.porque}
          </p>
        )}
        <p className="lw__note" data-acertos>
          Diagnósticos certos: {acertos} de {CASOS.length}
        </p>
      </div>
    </section>
  );
}
