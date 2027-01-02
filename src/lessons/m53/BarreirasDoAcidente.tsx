/*
 * Lesson 53.1: the Therac-25 accidents on a timeline, and the barriers that
 * had holes. Close any barrier and see where the accident would have stopped.
 */
import { useId, useState } from 'react';
import QueijoSuico from './QueijoSuico';
import { acidente, BARREIRAS, EVENTOS } from './acidente';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m53.css';

export default function BarreirasDoAcidente() {
  const titleId = useId();
  const [passo, setPasso] = useState(0);
  const [fechadas, setFechadas] = useState<Set<string>>(new Set());
  const ev = EVENTOS[passo]!;
  const r = acidente(fechadas);

  function alternar(id: string) {
    setFechadas((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  }

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Caso histórico</p>
        <h3 className="lw__title" id={titleId}>
          Seis barreiras furadas
        </h3>
        <p className="lw__lead">
          Siga a história do Therac-25 e veja qual barreira cada fato mostra furada. Depois feche
          uma barreira e descubra onde o acidente teria parado.
        </p>
      </div>
      <div className="lw__body">
        <div className="emb__reg">
          <p className="lw__legend" data-quando>
            {ev.quando} · fato {passo + 1} de {EVENTOS.length}
          </p>
          <p aria-live="polite">{ev.texto}</p>
          <div className="emb__tabs">
            <button
              type="button"
              className="lw__btn"
              disabled={passo === 0}
              onClick={() => setPasso((p) => p - 1)}
            >
              Fato anterior
            </button>
            <button
              type="button"
              className="lw__btn lw__btn--primary"
              disabled={passo === EVENTOS.length - 1}
              onClick={() => setPasso((p) => p + 1)}
            >
              Próximo fato
            </button>
          </div>
        </div>
        <QueijoSuico fechadas={fechadas} destaque={ev.barreira} />
        <div className="m53__barreiras">
          {BARREIRAS.map((b, i) => {
            const fechada = fechadas.has(b.id);
            return (
              <div
                key={b.id}
                className="m53__barreira"
                data-barreira={b.id}
                data-fechada={fechada ? 'sim' : 'nao'}
                data-destaque={ev.barreira === b.id ? 'sim' : 'nao'}
              >
                <label className="lw__check">
                  <input type="checkbox" checked={fechada} onChange={() => alternar(b.id)} />
                  <strong>
                    {i + 1}. {b.nome}
                  </strong>
                  {fechada ? ': funcionando' : ': furada'}
                </label>
                <p>{fechada ? b.teriaFeito : b.furo}</p>
              </div>
            );
          })}
        </div>
        <p
          className={`lw__status ${r.acontece ? 'lw__status--danger' : 'lw__status--ok'}`}
          aria-live="polite"
          data-resultado={r.acontece ? 'acidente' : 'evitado'}
        >
          <span className="lw__status-dot" aria-hidden="true" />
          {r.acontece
            ? 'Com todos os furos alinhados, o feixe forte chega ao paciente sem o alvo na frente.'
            : `Acidente evitado na barreira "${r.paradoEm!.nome}". Basta uma barreira funcionando; por isso os sistemas críticos usam várias, independentes.`}
        </p>
      </div>
    </section>
  );
}
