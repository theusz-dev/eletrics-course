/*
 * Lesson 22.7: modules start a CAN frame at the same instant; the student
 * steps through the identifier bit by bit and sees who drops out. Logic in
 * can-arbitration.ts. `<CanArbitration client:visible />`.
 */
import { useId, useState } from 'react';
import { ID_BITS, arbitrate, hexId, idBits } from './can-arbitration';
import '../../lessons/m00/widget.css';
import './m22.css';

/** Invented identifiers: each maker chooses its own. */
const MODULES = [
  { name: 'Freios (ABS)', id: 0x0a0 },
  { name: 'Motor', id: 0x0c8 },
  { name: 'Painel', id: 0x3d0 },
  { name: 'Ar-condicionado', id: 0x5a0 },
];

export default function CanArbitration() {
  const titleId = useId();
  const [on, setOn] = useState<boolean[]>([false, true, true, true]);
  const [step, setStep] = useState(0);

  const active = MODULES.filter((_, i) => on[i]);
  const result = arbitrate(active.map((m) => m.id));
  const winner = result.winner === null ? null : active[result.winner]!;

  const message = () => {
    if (!winner) return 'Marque pelo menos um módulo.';
    if (step === 0) return 'Barramento livre. Avance para enviar o primeiro bit.';
    const k = step - 1;
    const out = active.filter((_, i) => result.lostAt[i] === k).map((m) => m.name);
    const bit = `Bit ${step} de ${ID_BITS}: o barramento fica em ${result.bus[k]}.`;
    const lost = out.length
      ? ` ${out.join(' e ')} enviou 1, leu 0 e parou de transmitir.`
      : ' Ninguém sai.';
    const end = step === ID_BITS ? ` ${winner.name} venceu e segue com o quadro inteiro.` : '';
    return bit + lost + end;
  };

  return (
    <section className="lw m22 breakout" aria-labelledby={titleId}>
      <header className="lw__head">
        <p className="lw__kicker">Explore</p>
        <h3 id={titleId} className="lw__title">
          Quem fala primeiro no barramento
        </h3>
        <p className="lw__lead">Os identificadores são inventados para o exemplo.</p>
      </header>
      <div className="lw__body">
        <fieldset className="lw__group">
          <legend className="lw__legend">Quem tenta transmitir ao mesmo tempo</legend>
          <div className="lw__choices">
            {MODULES.map((m, i) => (
              <label key={m.name} className="lw__choice">
                <input
                  type="checkbox"
                  checked={on[i]}
                  onChange={(e) => {
                    setOn(on.map((v, j) => (j === i ? e.target.checked : v)));
                    setStep(0);
                  }}
                />
                <span>
                  {m.name} ({hexId(m.id)})
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="m22__scroll" tabIndex={0} role="region" aria-label="Bits do identificador">
          <table className="m22__bits">
            <caption className="lw__sr">Bits já enviados por cada módulo</caption>
            <thead>
              <tr>
                <th scope="col">Quem</th>
                {Array.from({ length: ID_BITS }, (_, k) => (
                  <th key={k} scope="col">
                    {k + 1}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {active.map((m, i) => (
                <tr key={m.name}>
                  <th scope="row">{m.name}</th>
                  {idBits(m.id).map((b, k) => {
                    const lost = result.lostAt[i];
                    const sent = k < step && (lost === null || lost === undefined || k <= lost);
                    return (
                      <td key={k} className={sent && k === lost ? 'is-lost' : undefined}>
                        {sent ? b : '·'}
                      </td>
                    );
                  })}
                </tr>
              ))}
              <tr className="m22__bus">
                <th scope="row">Barramento</th>
                {Array.from({ length: ID_BITS }, (_, k) => (
                  <td key={k}>{winner && k < step ? result.bus[k] : '·'}</td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>

        <p className="lw__output" aria-live="polite">
          {message()}
        </p>

        <div className="lw__choices">
          <button
            type="button"
            className="lw__btn lw__btn--primary"
            disabled={!winner || step === ID_BITS}
            onClick={() => setStep(step + 1)}
          >
            Próximo bit
          </button>
          <button
            type="button"
            className="lw__btn"
            disabled={!winner || step === ID_BITS}
            onClick={() => setStep(ID_BITS)}
          >
            Ir até o fim
          </button>
          <button type="button" className="lw__btn" onClick={() => setStep(0)}>
            Recomeçar
          </button>
        </div>
      </div>
    </section>
  );
}
