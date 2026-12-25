/* Lesson 26.9: four line followers with one fault each, bench measurements and the diagnosis. */
import { useState } from 'react';
import LineFollower from './LineFollower';
import { Frame, Status } from './Frame';
import { DIAGNOSES, ROBOTS, WORKSHOP_GAINS, type Bench, type DiagnosisId } from './oficina';

const BENCH: { key: keyof Bench; label: string }[] = [
  { key: 'battery', label: 'Medir a bateria' },
  { key: 'sensors', label: 'Ler os sensores no branco e na fita' },
  { key: 'wheels', label: 'Testar as rodas no ar' },
];

export default function Oficina() {
  const [index, setIndex] = useState(0);
  const [shown, setShown] = useState<(keyof Bench)[]>([]);
  const [answer, setAnswer] = useState<DiagnosisId | null>(null);
  const robot = ROBOTS[index]!;
  const pick = (i: number) => {
    setIndex(i);
    setShown([]);
    setAnswer(null);
  };

  return (
    <div className="robo__oficina">
      <div className="robo__buttons" role="group" aria-label="Escolha o robô da bancada">
        {ROBOTS.map((r, i) => (
          <button
            key={r.id}
            type="button"
            className={`lw__btn${i === index ? ' lw__btn--primary' : ''}`}
            aria-pressed={i === index}
            onClick={() => pick(i)}
          >
            {r.label}
          </button>
        ))}
      </div>
      <LineFollower
        key={robot.id}
        title={`${robot.label} na pista`}
        gains={WORKSHOP_GAINS}
        faults={robot.faults}
      />
      <Frame
        title={`${robot.label} na bancada`}
        lead="Meça antes de trocar peças. Depois escolha o defeito."
      >
        <div className="robo__buttons">
          {BENCH.map((b) => (
            <button
              key={b.key}
              type="button"
              className="lw__btn"
              disabled={shown.includes(b.key)}
              onClick={() => setShown([...shown, b.key])}
            >
              {b.label}
            </button>
          ))}
        </div>
        {shown.length > 0 && (
          <ul className="robo__medicoes" aria-live="polite">
            {shown.map((k) => (
              <li key={k}>{robot.bench[k]}</li>
            ))}
          </ul>
        )}
        <fieldset className="lw__group">
          <legend className="lw__legend">Qual é o defeito?</legend>
          <div className="lw__choices lw__choices--stack">
            {DIAGNOSES.map((d) => (
              <label key={d.id} className="lw__choice">
                <input
                  type="radio"
                  name={`robo-diagnostico-${robot.id}`}
                  checked={answer === d.id}
                  onChange={() => setAnswer(d.id)}
                />
                {d.label}
              </label>
            ))}
          </div>
        </fieldset>
        <div aria-live="polite">
          {answer === null ? null : answer === robot.answer ? (
            <Status tone="ok">Certo. {robot.why}</Status>
          ) : (
            <Status tone="warn">
              Ainda não. Compare o que o robô faz na pista com as medidas da bancada.
              {answer === 'ganho' &&
                ' Os ganhos são os mesmos que funcionam num robô sem defeito: o problema está em outra parte.'}
            </Status>
          )}
        </div>
      </Frame>
    </div>
  );
}
