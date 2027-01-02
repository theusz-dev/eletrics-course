/*
 * Lesson 39.8: three "firmware bugs" that are hardware. Read the complaint
 * and the log, put the probe where it matters, pick the diagnosis and apply
 * the fix. Cases in ruido.ts.
 */
import { useId, useState } from 'react';
import { CASOS, caso as getCaso, type CasoId } from './ruido';
import LogSerial from './LogSerial';
import TelaDeOsciloscopio, { CH1 } from './TelaDeOsciloscopio';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m39.css';

export default function TresBugsDeHardware() {
  const id = useId();
  const [casoId, setCasoId] = useState<CasoId>('botao');
  const [ponto, setPonto] = useState(0);
  const [resp, setResp] = useState<string | null>(null);
  const [corrigido, setCorrigido] = useState(false);
  const c = getCaso(casoId);
  const p = c.pontos[ponto] ?? c.pontos[0]!;
  const opcao = c.opcoes.find((o) => o.id === resp);

  const trocar = (k: CasoId) => {
    setCasoId(k);
    setPonto(0);
    setResp(null);
    setCorrigido(false);
  };

  return (
    <section className="lw not-prose" aria-labelledby={`${id}-t`}>
      <div className="lw__head">
        <p className="lw__kicker">Investigue</p>
        <h3 className="lw__title" id={`${id}-t`}>
          Três bugs que não estão no código
        </h3>
        <p className="lw__lead">
          Cada caso chegou como "bug de firmware". Leia a queixa e o log, ponha a ponta de prova
          onde interessa e escolha o diagnóstico.
        </p>
      </div>
      <div className="lw__body">
        <div className="emb__tabs" role="group" aria-label="Caso">
          {CASOS.map((k, i) => (
            <button
              key={k.id}
              type="button"
              className="lw__btn"
              aria-pressed={k.id === casoId}
              onClick={() => trocar(k.id)}
            >
              {i + 1}. {k.titulo}
            </button>
          ))}
        </div>
        <p>
          <strong>Queixa:</strong> {c.queixa}
        </p>
        <LogSerial lines={c.log} label="Log do firmware" />

        {c.pontos.length > 1 && (
          <fieldset className="lw__group">
            <legend className="lw__legend">Onde medir</legend>
            <div className="lw__choices">
              {c.pontos.map((pt, i) => (
                <label key={pt.id} className="lw__choice">
                  <input
                    type="radio"
                    name={`${id}-p`}
                    checked={i === ponto}
                    onChange={() => setPonto(i)}
                  />
                  {pt.label}
                </label>
              ))}
            </div>
          </fieldset>
        )}
        <TelaDeOsciloscopio
          label={`${p.label}: ${p.descreve(corrigido)}`}
          tDiv={c.tDiv}
          t0={c.t0}
          traces={[
            {
              id: 'ch1',
              label: 'CH1',
              color: CH1,
              perDiv: p.perDiv,
              zeroDiv: p.zeroDiv,
              points: p.onda(corrigido),
            },
          ]}
          lines={ponto === 0 ? (c.limiares ?? []).map((l) => ({ traceId: 'ch1', ...l })) : []}
          status={p.label}
        />
        <p className="lw__note" data-descricao>
          {p.descreve(corrigido)}
        </p>

        <fieldset className="lw__group">
          <legend className="lw__legend">Diagnóstico</legend>
          <div className="lw__choices lw__choices--stack">
            {c.opcoes.map((o) => (
              <label key={o.id} className="lw__choice">
                <input
                  type="radio"
                  name={`${id}-d-${c.id}`}
                  checked={resp === o.id}
                  onChange={() => setResp(o.id)}
                />
                {o.texto}
              </label>
            ))}
          </div>
        </fieldset>
        {opcao && (
          <p
            className={`lw__status ${opcao.certo ? 'lw__status--ok' : 'lw__status--warn'}`}
            aria-live="polite"
            data-diagnostico={opcao.certo ? 'certo' : 'errado'}
          >
            <span className="lw__status-dot" aria-hidden="true" />
            {opcao.feedback}
          </p>
        )}
        {opcao?.certo && (
          <div className="lw__output">
            <p>
              <strong>Conserto:</strong> {c.conserto}
            </p>
            <label className="lw__check">
              <input
                type="checkbox"
                checked={corrigido}
                onChange={(e) => setCorrigido(e.target.checked)}
              />
              Aplicar o conserto e medir de novo
            </label>
          </div>
        )}
      </div>
    </section>
  );
}
