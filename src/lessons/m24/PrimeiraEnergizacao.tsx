/*
 * Lesson 24.7: the student runs the power-up checklist on four boards and
 * says what is wrong with each one. A step only opens after the previous one.
 */
import { useId, useState } from 'react';
import {
  FAULT_IDS,
  FAULTS,
  reading,
  shouldNotPower,
  STEPS,
  type Fault,
  type Step,
} from './energizacao';
import '../m00/widget.css';
import './m24.css';

const BOARDS: Fault[] = ['q1-curto', 'nenhum', 'd1-invertido', 'ponte-c1'];
const ORDER = Object.keys(STEPS) as Step[];

export default function PrimeiraEnergizacao() {
  const titleId = useId();
  const [board, setBoard] = useState(0);
  const [done, setDone] = useState(0);
  const [answer, setAnswer] = useState<Fault>();
  const fault = BOARDS[board]!;
  const seen = new Set(ORDER.slice(0, done));
  const choose = (i: number) => {
    setBoard(i);
    setDone(0);
    setAnswer(undefined);
  };
  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Bancada</p>
        <h3 className="lw__title" id={titleId}>
          Quatro placas para ligar pela primeira vez
        </h3>
        <p className="lw__lead">
          Escolha uma placa e faça os passos do roteiro na ordem. Quando uma leitura fugir do
          esperado, diga qual é o problema.
        </p>
      </div>
      <div className="lw__body">
        <div className="lw__row" role="group" aria-label="Placa">
          {BOARDS.map((_, i) => (
            <button
              key={i}
              type="button"
              className="btn"
              aria-pressed={i === board}
              onClick={() => choose(i)}
            >
              Placa {i + 1}
            </button>
          ))}
        </div>
        <ol className="energia__passos">
          {ORDER.slice(0, done).map((s) => (
            <li key={s}>
              <strong>{STEPS[s]}</strong>
              <p>{reading(fault, s)}</p>
            </li>
          ))}
        </ol>
        {done < ORDER.length && (
          <button type="button" className="btn" onClick={() => setDone(done + 1)}>
            {STEPS[ORDER[done]!]}
          </button>
        )}
        {shouldNotPower(fault, seen) && (
          <p role="alert">
            <strong>Há um curto entre VCC e GND.</strong> Numa placa real, não ligue: corrija
            primeiro. O passo seguinte só mostra o que o limite de corrente seguraria.
          </p>
        )}
        <fieldset className="lw__group">
          <legend className="lw__legend">Qual é o problema desta placa?</legend>
          {FAULT_IDS.map((id) => (
            <label key={id}>
              <input
                type="radio"
                name={`${titleId}-falha`}
                checked={answer === id}
                onChange={() => setAnswer(id)}
              />{' '}
              {FAULTS[id].label}
            </label>
          ))}
        </fieldset>
        <p role="status">
          {answer &&
            (answer === fault
              ? `Isso. ${FAULTS[fault].fix}`
              : 'Ainda não. Faça mais passos do roteiro e compare as leituras.')}
        </p>
      </div>
    </section>
  );
}
