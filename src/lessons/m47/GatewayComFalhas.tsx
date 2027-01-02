/*
 * Lesson 47.10: six gateway boards with one fault each. Read the console,
 * run commands at the prompt the board reaches (U-Boot or Linux) and pick
 * the diagnosis.
 */
import { useId, useState } from 'react';
import SerialTerminal from '../embarcados/SerialTerminal';
import { CASOS, comando } from './gateway';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m47.css';

/** Fixed shuffle so the right answer is not always first. */
const ORDEM = [
  [1, 0, 2],
  [2, 1, 0],
  [0, 2, 1],
  [1, 2, 0],
  [2, 0, 1],
  [0, 1, 2],
];

export default function GatewayComFalhas() {
  const titleId = useId();
  const [k, setK] = useState(0);
  const [resp, setResp] = useState<Record<number, number>>({});
  const caso = CASOS[k]!;
  const opcoes = ORDEM[k]!.map((i) => caso.opcoes[i]!);
  const escolhida = resp[k];
  const acertos = CASOS.filter((_, i) => resp[i] !== undefined && ORDEM[i]![resp[i]!] === 0).length;

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Oficina</p>
        <h3 className="lw__title" id={titleId}>
          Seis gateways com defeito
        </h3>
        <p className="lw__lead">
          Cada placa voltou do campo com uma queixa. Leia o console, investigue com os comandos
          (digite help ou ajuda) e escolha o diagnóstico.
        </p>
      </div>
      <div className="lw__body">
        <label className="lw__field">
          <span className="lw__legend">Placa</span>
          <select value={k} onChange={(e) => setK(Number(e.target.value))}>
            {CASOS.map((c, i) => (
              <option key={c.placa} value={i}>
                Placa {c.placa}
                {resp[i] !== undefined ? (ORDEM[i]![resp[i]!] === 0 ? ' ✓' : ' ✗') : ''}
              </option>
            ))}
          </select>
        </label>
        <p className="lw__note" data-queixa>
          <strong>Queixa:</strong> {caso.queixa}
        </p>
        <SerialTerminal
          label={`Console serial da placa ${caso.placa}`}
          resetKey={String(k)}
          onLine={(line) => comando(caso, line)}
          intro={[
            ...caso.console.map((t) => ({ kind: 'out' as const, text: t })),
            {
              kind: 'sys',
              text:
                caso.prompt === 'uboot'
                  ? '=> (prompt do U-Boot; digite help)'
                  : '# (shell de root; digite ajuda)',
            },
          ]}
          placeholder={
            caso.prompt === 'uboot' ? 'Ex.: printenv bootargs' : 'Ex.: journalctl -u gateway'
          }
        />
        <fieldset className="lw__group">
          <legend className="lw__legend">Qual é o defeito?</legend>
          <div className="lw__choices lw__choices--stack">
            {opcoes.map((o, i) => (
              <label key={i} className="lw__choice">
                <input
                  type="radio"
                  name={`gateway-${k}`}
                  checked={escolhida === i}
                  onChange={() => setResp((r) => ({ ...r, [k]: i }))}
                />
                {o.texto}
              </label>
            ))}
          </div>
        </fieldset>
        {escolhida !== undefined && (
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
