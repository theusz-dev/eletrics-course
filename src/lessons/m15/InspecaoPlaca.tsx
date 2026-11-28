/*
 * Lesson 15.3: "what is wrong with this board?". The timer board shows one
 * defect per round; the student turns and zooms the 3D board, names the
 * defect and then reads where it is, how to confirm it and how to fix it.
 * Five rounds, one per defect, in an order that changes on each replay.
 * Model in ./inspecao.ts.
 */
import { useId, useMemo, useState } from 'react';
import Viewer from '../../three/core/Viewer';
import { DEFECTS, defectInfo, roundOrder, type BoardDefect } from './inspecao';
import '../m00/widget.css';
import './m15.css';

/** The accessible description names the board, never the defect (that would give it away). */
const DESCRIPTION =
  'Placa temporizadora de 12 V vista em 3D, com um defeito escondido. Gire, aproxime e vire a placa para ver o lado da solda.';

export default function InspecaoPlaca({ poster }: { poster?: string }) {
  const id = useId();
  const [seed, setSeed] = useState(1);
  const order = useMemo(() => roundOrder(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [chosen, setChosen] = useState<BoardDefect | null>(null);
  const [score, setScore] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const done = index >= order.length;
  const current = order[Math.min(index, order.length - 1)]!;
  const info = defectInfo(current);
  const right = chosen === current;
  const props = useMemo(
    () => ({
      defect: current,
      labels: false,
      flip: chosen !== null ? current === 'solda-fria' : flipped,
    }),
    [current, chosen, flipped],
  );

  const choose = (d: BoardDefect) => {
    if (chosen) return;
    setChosen(d);
    if (d === current) setScore((s) => s + 1);
  };
  const next = () => {
    setChosen(null);
    setFlipped(false);
    setIndex((i) => i + 1);
  };
  const restart = () => {
    setSeed((s) => s + 1);
    setIndex(0);
    setChosen(null);
    setFlipped(false);
    setScore(0);
  };

  return (
    <section className="lw inspecao" aria-labelledby={`${id}-titulo`}>
      <header className="lw__head">
        <p className="lw__kicker">Inspeção visual</p>
        <h3 id={`${id}-titulo`} className="lw__title">
          O que há de errado nesta placa?
        </h3>
        <p className="lw__lead">
          Cada rodada mostra a placa temporizadora com um defeito. Gire, aproxime e, se precisar,
          vire a placa (o lado da solda também conta). Depois diga o que encontrou.
        </p>
      </header>
      <div className="lw__body">
        <div className="inspecao__vista">
          <Viewer
            part="relay-timer-board"
            props={props}
            height={340}
            poster={poster}
            label="Modelo 3D: placa temporizadora com um defeito para encontrar"
            description={DESCRIPTION}
          />
          {!done && chosen === null && (
            <div className="inspecao__acoes">
              <button
                type="button"
                className="lw__btn"
                aria-pressed={flipped}
                onClick={() => setFlipped((f) => !f)}
              >
                {flipped ? 'Mostrar o lado dos componentes' : 'Virar a placa (lado da solda)'}
              </button>
            </div>
          )}
        </div>
        {done ? (
          <div className="lw__output" aria-live="polite">
            <p className="lw__value-label">Resultado</p>
            <p className="lw__value inspecao__placar">
              {score} de {order.length}
            </p>
            <p className="lw__note">
              {score === order.length
                ? 'Todos encontrados. Na bancada, a lupa e uma boa luz fazem o mesmo papel do zoom.'
                : 'Jogue de novo: a ordem dos defeitos muda. Os que faltaram ficam no lado da solda ou pedem zoom.'}
            </p>
            <div>
              <button type="button" className="lw__btn lw__btn--primary" onClick={restart}>
                Jogar de novo
              </button>
            </div>
          </div>
        ) : (
          <>
            <fieldset className="lw__group">
              <legend className="lw__legend">
                Placa {index + 1} de {order.length}: qual é o defeito?
              </legend>
              <div className="lw__choices lw__choices--stack">
                {DEFECTS.map((d) => (
                  <label key={d.id} className="lw__choice">
                    <input
                      type="radio"
                      name={`${id}-r${index}`}
                      checked={chosen === d.id}
                      disabled={chosen !== null && chosen !== d.id}
                      onChange={() => choose(d.id)}
                    />
                    {d.name}
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="lw__output" aria-live="polite">
              {chosen ? (
                <>
                  <p
                    className="inspecao__feedback"
                    data-ok={right ? '' : undefined}
                    data-erro={right ? undefined : ''}
                  >
                    <strong>{right ? 'Certo!' : `Não: é ${info.name.toLowerCase()}.`}</strong> Onde:{' '}
                    {info.where}.
                  </p>
                  <dl className="inspecao__ficha">
                    <dt>O que denuncia</dt>
                    <dd>{info.sign}</dd>
                    <dt>Como confirmar</dt>
                    <dd>{info.confirm}</dd>
                    <dt>Por que acontece</dt>
                    <dd>{info.cause}</dd>
                    <dt>Conserto</dt>
                    <dd>{info.fix}</dd>
                  </dl>
                  <div>
                    <button type="button" className="lw__btn lw__btn--primary" onClick={next}>
                      {index + 1 < order.length ? 'Próxima placa' : 'Ver o resultado'}
                    </button>
                  </div>
                </>
              ) : (
                <p className="lw__note">
                  Acertos: <span className="inspecao__placar">{score}</span>
                </p>
              )}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
