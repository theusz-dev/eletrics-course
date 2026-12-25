/* Lesson 25.9: workshop bench, find why the bicycle lost range by measuring. */
import { useMemo, useState } from 'react';
import { CAUSES, FEEDBACK, READINGS, buildCase, type Cause, type Reading } from './bancada';
import { Frame, Status } from './Frame';

const ORDER: Cause[] = ['grupo', 'carregador', 'desbalanceada', 'freio'];

export default function BancadaBateria() {
  const [round, setRound] = useState(0);
  const cause = ORDER[round % ORDER.length]!;
  const c = useMemo(() => buildCase(cause), [cause]);
  const [taken, setTaken] = useState<Reading[]>([]);
  const [guess, setGuess] = useState<Cause | null>(null);
  const done = guess === cause;

  const next = () => {
    setRound(round + 1);
    setTaken([]);
    setGuess(null);
  };

  return (
    <Frame
      title={`Caso ${(round % ORDER.length) + 1} de ${ORDER.length}: a bicicleta perdeu autonomia`}
      lead="O dono diz que a bicicleta rodava 40 km com uma carga e agora faz pouco mais de 20. Escolha o que medir, na ordem que quiser. Cada medida custa tempo: tente acertar com poucas."
    >
      <div className="mob__buttons">
        {READINGS.map(([id, label]) => (
          <button
            key={id}
            type="button"
            className="lw__btn"
            aria-pressed={taken.includes(id)}
            disabled={taken.includes(id)}
            onClick={() => setTaken([...taken, id])}
          >
            {label}
          </button>
        ))}
      </div>
      {taken.length > 0 && (
        <ol className="mob__log" aria-live="polite">
          {taken.map((id) => (
            <li key={id}>
              <strong>{READINGS.find(([r]) => r === id)![1]}:</strong> {c.readings[id]}
            </li>
          ))}
        </ol>
      )}
      <fieldset className="lw__group">
        <legend className="lw__legend">Qual é a causa?</legend>
        <div className="lw__choices lw__choices--stack">
          {CAUSES.map(([id, label]) => (
            <button
              key={id}
              type="button"
              className="lw__btn"
              aria-pressed={guess === id}
              disabled={done || taken.length === 0}
              onClick={() => setGuess(id)}
            >
              {label}
            </button>
          ))}
        </div>
      </fieldset>
      <div className="lw__output" aria-live="polite">
        {taken.length === 0 ? (
          <Status tone="warn">Meça alguma coisa antes de dar o diagnóstico.</Status>
        ) : guess === null ? (
          <Status tone="warn">
            {taken.length} medida{taken.length > 1 ? 's' : ''} até agora. Quando tiver certeza,
            escolha a causa.
          </Status>
        ) : done ? (
          <>
            <Status tone="ok">
              Certo, com {taken.length} medida{taken.length > 1 ? 's' : ''}. {FEEDBACK[cause]}
            </Status>
            <button type="button" className="lw__btn lw__btn--primary" onClick={next}>
              Próximo caso
            </button>
          </>
        ) : (
          <Status tone="danger">
            Ainda não. Compare as medidas com o que você esperaria dessa causa e meça o que falta.
          </Status>
        )}
      </div>
    </Frame>
  );
}
