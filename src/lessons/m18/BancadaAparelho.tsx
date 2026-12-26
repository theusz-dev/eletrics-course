/*
 * Lessons 18.2 to 18.5 and 18.10: an unplugged appliance with one hidden fault. The
 * student moves two ohmmeter probes between named points (and does
 * other tests, such as turning the shaft by hand) and names the culprit.
 * Model and numbers in ./bancada.ts.
 */
import { Fragment, useId, useState, type ReactNode } from 'react';
import {
  APPLIANCES,
  measure,
  pickFault,
  reading,
  type Appliance,
  type ApplianceId,
  type BenchFault,
  type BenchPart,
} from './bancada';
import '../m00/widget.css';
import './m18.css';

/** One part between its two points: a wire with a box, a zigzag or two plates. */
function PartShape({ part, appliance }: { part: BenchPart; appliance: Appliance }) {
  const at = (id: string) => appliance.points.find((p) => p.id === id)!.at;
  const [x1, y1] = at(part.a);
  const [x2, y2] = part.drawTo ?? at(part.b);
  const length = Math.hypot(x2 - x1, y2 - y1);
  const angle = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
  const vertical = Math.abs(x2 - x1) < Math.abs(y2 - y1);
  const mid = length / 2;
  const zigzag = [0, 1, 2, 3, 4, 5].map((i) => `L${mid - 25 + i * 10} ${i % 2 ? 8 : -8}`).join('');
  return (
    <g>
      <g transform={`translate(${x1} ${y1}) rotate(${angle})`}>
        {part.draw === 'fio' && <path d={`M0 0H${length}`} className="aparelho__fio" />}
        {part.draw === 'caixa' && (
          <>
            <path d={`M0 0H${length}`} className="aparelho__fio" />
            <rect x={mid - 22} y={-10} width={44} height={20} rx={4} className="aparelho__peca" />
          </>
        )}
        {part.draw === 'resistencia' && (
          <path d={`M0 0H${mid - 30}${zigzag}L${mid + 30} 0H${length}`} className="aparelho__fio" />
        )}
        {part.draw === 'capacitor' && (
          <path
            d={`M0 0H${mid - 4}M${mid - 4} -13V13M${mid + 4} -13V13M${mid + 4} 0H${length}`}
            className="aparelho__fio"
          />
        )}
      </g>
      <text
        x={(x1 + x2) / 2 + (vertical ? 16 : 0)}
        y={(y1 + y2) / 2 + (vertical ? 4 : y1 > 110 ? 24 : -32)}
        className={vertical ? 'aparelho__rotulo' : 'aparelho__rotulo aparelho__rotulo--meio'}
      >
        {part.name}
      </text>
    </g>
  );
}

function Drawing({
  appliance,
  red,
  black,
  onPick,
}: {
  appliance: Appliance;
  red: string;
  black: string;
  onPick: (id: string) => void;
}) {
  return (
    <svg viewBox="0 0 410 215" className="aparelho__desenho" aria-hidden="true">
      {appliance.body && (
        <>
          <path
            d={`M${appliance.body.from.join(' ')}L${appliance.body.to.join(' ')}`}
            className="aparelho__base"
          />
          <text
            x={appliance.body.from[0]}
            y={appliance.body.from[1] + 22}
            className="aparelho__rotulo"
          >
            {appliance.body.name}
          </text>
        </>
      )}
      {appliance.parts
        .filter((p) => p.id !== 'isolacao')
        .map((p) => (
          <Fragment key={p.id}>
            <PartShape part={p} appliance={appliance} />
            {p.drawTo && (
              <path
                d={`M${p.drawTo.join(' ')}L${appliance.points.find((q) => q.id === p.b)!.at.join(' ')}`}
                className="aparelho__fio"
              />
            )}
          </Fragment>
        ))}
      {appliance.points.map(({ id, at: [x, y] }) => (
        <g
          key={id}
          className="aparelho__ponto"
          data-probe={id === red ? 'red' : id === black ? 'black' : undefined}
          onClick={() => onPick(id)}
        >
          <circle cx={x} cy={y} r="14" className="aparelho__alvo" />
          <circle cx={x} cy={y} r="6" className="aparelho__no" />
          <text x={x - 8} y={y > 110 && id !== 'B' ? y + 24 : y - 14} className="aparelho__nome">
            {id}
          </text>
        </g>
      ))}
    </svg>
  );
}

export interface BancadaProps {
  appliance: Appliance;
  fault: BenchFault;
  kicker?: string;
  /** Shown after the answer, instead of nothing. */
  after?: ReactNode;
  onAnswer?: (right: boolean) => void;
}

/** One appliance with one fault, up to the answer. Mount it again (key) for another fault. */
export function Bancada({ appliance, fault, kicker = 'Bancada', after, onAnswer }: BancadaProps) {
  const id = useId();
  const [red, setRed] = useState('P1');
  const [black, setBlack] = useState('P2');
  const [nextProbe, setNextProbe] = useState<'red' | 'black'>('red');
  const [log, setLog] = useState<string[]>([]);
  const [guess, setGuess] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const right = guess === fault.id;
  const value = reading(measure(appliance, fault, red, black));
  const note = (text: string) => setLog((l) => (l.includes(text) ? l : [...l, text]));
  // Clicks on the drawing alternate: the first moves the red probe, the next the black.
  const pick = (p: string) => {
    if (nextProbe === 'red') setRed(p);
    else setBlack(p);
    setNextProbe(nextProbe === 'red' ? 'black' : 'red');
  };
  const probe = (label: string, key: string, current: string, set: (p: string) => void) => (
    <div className="lw__field">
      <label htmlFor={`${id}-${key}`}>{label}</label>
      <select id={`${id}-${key}`} value={current} onChange={(e) => set(e.target.value)}>
        {appliance.points.map((p) => (
          <option key={p.id} value={p.id}>
            {p.label}
          </option>
        ))}
      </select>
    </div>
  );

  return (
    <section className="lw aparelho" aria-labelledby={`${id}-titulo`} data-aparelho={appliance.id}>
      <header className="lw__head">
        <p className="lw__kicker">{kicker}</p>
        <h3 id={`${id}-titulo`} className="lw__title">
          {appliance.title}
        </h3>
        <p className="lw__lead">{appliance.lead}</p>
      </header>
      <div className="lw__body">
        <p className="aparelho__sintoma">
          <strong>O dono conta:</strong> {fault.symptom}
        </p>
        <Drawing appliance={appliance} red={red} black={black} onPick={pick} />
        <p className="aparelho__dica">
          Toque num ponto do desenho para levar a ponta {nextProbe === 'red' ? 'vermelha' : 'preta'}{' '}
          até ele, ou escolha as pontas nas listas.
        </p>
        <div className="lw__controls lw__controls--cols">
          {probe('Ponta vermelha', 'red', red, setRed)}
          {probe('Ponta preta', 'black', black, setBlack)}
        </div>
        <div className="lw__output" aria-live="polite">
          <p className="lw__value-label">
            Ohmímetro ({red} e {black})
          </p>
          <p className="lw__value aparelho__leitura" data-leitura>
            {value}
          </p>
          <div className="aparelho__botoes">
            <button
              type="button"
              className="lw__btn"
              onClick={() => note(`${red} e ${black}: ${value}`)}
            >
              Anotar a medida
            </button>
            {appliance.tests?.map((t) => (
              <button
                key={t.id}
                type="button"
                className="lw__btn"
                onClick={() => note(fault.tests?.[t.id] ?? t.normal)}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
        {log.length > 0 && (
          <div className="aparelho__log" aria-live="polite">
            <p className="lw__value-label">Anotações</p>
            <ol>
              {log.map((text) => (
                <li key={text}>{text}</li>
              ))}
            </ol>
          </div>
        )}
        <fieldset className="lw__group">
          <legend className="lw__legend">Qual é o defeito?</legend>
          <div className="lw__choices">
            {appliance.faults.map((f) => (
              <label key={f.id} className="lw__choice">
                <input
                  type="radio"
                  name={`${id}-palpite`}
                  checked={guess === f.id}
                  disabled={done}
                  onChange={() => setGuess(f.id)}
                />
                {f.name}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="lw__output" aria-live="polite">
          {done ? (
            <>
              <p className="aparelho__resultado" data-ok={right ? 'sim' : 'nao'}>
                <strong>{right ? 'Achou!' : `Não era isso. O defeito: ${fault.name}.`}</strong>{' '}
                {fault.cause}
              </p>
              {after}
            </>
          ) : (
            <div>
              <button
                type="button"
                className="lw__btn lw__btn--primary"
                disabled={guess === null}
                onClick={() => {
                  setDone(true);
                  onAnswer?.(right);
                }}
              >
                Confirmar
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export default function BancadaAparelho({ aparelho }: { aparelho: ApplianceId }) {
  const appliance = APPLIANCES[aparelho];
  const [turn, setTurn] = useState(0);
  return (
    <Bancada
      key={turn}
      appliance={appliance}
      fault={pickFault(appliance, turn)}
      after={
        <div>
          <button
            type="button"
            className="lw__btn lw__btn--primary"
            onClick={() => setTurn(turn + 1)}
          >
            Outro defeito
          </button>
        </div>
      }
    />
  );
}
