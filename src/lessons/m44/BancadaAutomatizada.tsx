/*
 * Lesson 44.5: an automated bench. A script drives the power supply and the
 * multimeter over SCPI, presses the button with a relay and reads the serial
 * port. Test four boards and diagnose each one from the report.
 */
import { useId, useState } from 'react';
import CodeListing from '../embarcados/CodeListing';
import LogView from './LogView';
import { BANCADA_PY, PLACAS_BANCADA, testarPlaca } from './bancada';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m44.css';

const ORDEM = [
  [1, 0, 2],
  [0, 2, 1],
  [2, 1, 0],
  [1, 2, 0],
];

export default function BancadaAutomatizada() {
  const titleId = useId();
  const [k, setK] = useState(0);
  const [testada, setTestada] = useState<Record<number, boolean>>({});
  const [resposta, setResposta] = useState<Record<number, number>>({});
  const caso = PLACAS_BANCADA[k]!;
  const rel = testada[k] ? testarPlaca(caso.defeito) : undefined;
  const escolhida = resposta[k];
  const opcoes = ORDEM[k]!.map((i) => caso.opcoes[i]!);
  const acertos = PLACAS_BANCADA.filter((_, i) => {
    const r = resposta[i];
    return r !== undefined && ORDEM[i]![r] === 0;
  }).length;

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Hardware no laço</p>
        <h3 className="lw__title" id={titleId}>
          A bancada que testa sozinha
        </h3>
        <p className="lw__lead">
          Computador, fonte programável, multímetro, um relé no lugar do dedo e a placa na serial.
          Encaixe cada placa, rode o script e diga o que está errado.
        </p>
      </div>
      <div className="lw__body">
        <div className="emb__tabs" role="group" aria-label="Placa na bancada">
          {PLACAS_BANCADA.map((c, i) => (
            <button
              key={c.placa}
              type="button"
              className="lw__btn"
              aria-pressed={i === k}
              onClick={() => setK(i)}
            >
              Placa {c.placa}
              {resposta[i] !== undefined ? (ORDEM[i]![resposta[i]!] === 0 ? ' ✓' : ' ✗') : ''}
            </button>
          ))}
        </div>
        <button
          type="button"
          className="lw__btn lw__btn--primary"
          onClick={() => setTestada((t) => ({ ...t, [k]: true }))}
        >
          Rodar o teste da placa {caso.placa}
        </button>
        {rel && (
          <>
            <LogView
              label={`Tráfego da bancada com a placa ${caso.placa}`}
              lines={[{ kind: 'in', text: '$ python testar_placa.py' }, ...rel.log]}
            />
            <div className="emb__scroll" tabIndex={0} aria-label="Relatório do teste">
              <table className="emb__table" data-relatorio>
                <thead>
                  <tr>
                    <th>Passo</th>
                    <th>Medido</th>
                    <th>Limite</th>
                    <th>Resultado</th>
                  </tr>
                </thead>
                <tbody>
                  {rel.medidas.map((m) => (
                    <tr key={m.passo}>
                      <td>{m.passo}</td>
                      <td className="emb__mono">{m.valor}</td>
                      <td>{m.limite}</td>
                      <td className={m.passou ? 'm44__pass' : 'm44__fail'}>
                        {m.passou ? 'passou' : 'falhou'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p
              className={`lw__status ${rel.aprovada ? 'lw__status--ok' : 'lw__status--danger'}`}
              aria-live="polite"
              data-aprovada={rel.aprovada ? 'sim' : 'nao'}
            >
              <span className="lw__status-dot" aria-hidden="true" />
              {rel.aprovada
                ? 'Placa aprovada.'
                : rel.abortou
                  ? 'Placa reprovada. O script parou no primeiro passo e desligou a fonte.'
                  : 'Placa reprovada.'}
            </p>
            <fieldset className="lw__group">
              <legend className="lw__legend">Diagnóstico da placa {caso.placa}</legend>
              <div className="lw__choices lw__choices--stack">
                {opcoes.map((o, i) => (
                  <label key={i} className="lw__choice">
                    <input
                      type="radio"
                      name={`bancada-${k}-${titleId}`}
                      checked={escolhida === i}
                      onChange={() => setResposta((r) => ({ ...r, [k]: i }))}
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
          </>
        )}
        <p className="lw__note" data-acertos>
          Diagnósticos certos: {acertos} de {PLACAS_BANCADA.length}
        </p>
        <CodeListing code={BANCADA_PY} label="testar_placa.py" />
      </div>
    </section>
  );
}
