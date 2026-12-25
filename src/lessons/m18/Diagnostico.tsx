/**
 * Lessons 18.7, 18.9 and 18.10: a faulty appliance, a list of checks and the
 * guess. The washing machine also runs its cycle with the fault; the TV
 * shows the block diagram of its supply.
 */
import { useId, useState, type ReactNode } from 'react';
import {
  checkFault,
  checkResult,
  LAVADORA,
  TV,
  type CheckBench,
  type CheckFault,
} from './verificacoes';
import Lavadora from './Lavadora';
import type { WasherFault } from './etapas-lavadora';
import '../m00/widget.css';
import './m18.css';

const BENCHES = { lavadora: LAVADORA, tv: TV };

const BLOCKS: [string, string, number, number][] = [
  ['Fusível', 'e filtro', 10, 20],
  ['Retificador', '180 V', 120, 20],
  ['MOSFET', 'e trafo', 230, 20],
  ['Fonte 5 V', 'de espera', 10, 130],
  ['Fonte 12 V', '', 120, 130],
  ['Driver', 'dos LEDs', 230, 130],
  ['Placa', 'principal', 65, 220],
  ['Barras', 'de LED', 230, 220],
];

function TvBlocks() {
  return (
    <svg
      viewBox="0 0 340 280"
      className="aparelho__desenho"
      role="img"
      aria-label="Blocos da TV. Lado quente: fusível, retificador, MOSFET e transformador. Lado frio: fonte de 5 V de espera, fonte de 12 V e driver dos LEDs. A placa principal recebe 5 V e 12 V e manda os sinais PS_ON e BL_ON. O driver alimenta as barras de LED."
    >
      <g aria-hidden="true">
        <path
          d="M110 42H120M220 42H230M280 64V100M60 130V100H280V130M170 100V130M60 174V242H65M170 174V220M165 235H200V160H230M280 174V220"
          className="aparelho__fio"
        />
        <path d="M2 86H338" className="tv__barreira" />
        <text x="4" y="80" className="aparelho__rotulo">
          lado quente, ligado à rede
        </text>
        <text x="4" y="101" className="aparelho__rotulo">
          lado frio
        </text>
        <text x="203" y="200" className="aparelho__rotulo">
          BL_ON
        </text>
        <text x="66" y="200" className="aparelho__rotulo">
          5 V
        </text>
        <text x="140" y="200" className="aparelho__rotulo">
          12 V
        </text>
        {BLOCKS.map(([a, b, x, y]) => (
          <g key={a}>
            <rect x={x} y={y} width="100" height="44" rx="6" className="aparelho__peca" />
            <text
              x={x + 50}
              y={y + (b ? 19 : 26)}
              className="aparelho__nome aparelho__rotulo--meio"
            >
              {a}
            </text>
            {b && (
              <text x={x + 50} y={y + 35} className="aparelho__rotulo aparelho__rotulo--meio">
                {b}
              </text>
            )}
          </g>
        ))}
      </g>
    </svg>
  );
}

export interface DiagnosticoCaseProps {
  bench: CheckBench;
  fault: CheckFault;
  kicker?: string;
  after?: ReactNode;
  onAnswer?: (right: boolean) => void;
}

/** One case, up to the answer. Mount it again (key) for another fault. */
export function DiagnosticoCase({
  bench,
  fault,
  kicker = 'Bancada',
  after,
  onAnswer,
}: DiagnosticoCaseProps) {
  const id = useId();
  const [seen, setSeen] = useState<string[]>([]);
  const [guess, setGuess] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const right = guess === fault.id;

  return (
    <section className="lw aparelho" aria-labelledby={`${id}-titulo`} data-aparelho={bench.id}>
      <header className="lw__head">
        <p className="lw__kicker">{kicker}</p>
        <h3 id={`${id}-titulo`} className="lw__title">
          {bench.title}
        </h3>
        <p className="lw__lead">{bench.lead}</p>
      </header>
      <div className="lw__body">
        <p className="aparelho__sintoma">
          <strong>O dono conta:</strong> {fault.symptom}
        </p>
        {bench.id === 'lavadora' ? <Lavadora fault={fault.id as WasherFault} /> : <TvBlocks />}
        <div className="lw__group">
          <p className="lw__legend">Verificações</p>
          <div className="aparelho__botoes">
            {bench.checks.map((c) => (
              <button
                key={c.id}
                type="button"
                className="lw__btn"
                onClick={() => setSeen((s) => (s.includes(c.id) ? s : [...s, c.id]))}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>
        <div className="aparelho__log" aria-live="polite">
          {seen.length > 0 && (
            <>
              <p className="lw__value-label">Anotações</p>
              <ol>
                {seen.map((c) => (
                  <li key={c}>{checkResult(bench, fault, c)}</li>
                ))}
              </ol>
            </>
          )}
        </div>
        <fieldset className="lw__group">
          <legend className="lw__legend">Qual é o defeito?</legend>
          <div className="lw__choices">
            {bench.faults.map((f) => (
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

export default function Diagnostico({ aparelho }: { aparelho: keyof typeof BENCHES }) {
  const bench = BENCHES[aparelho];
  const [turn, setTurn] = useState(0);
  return (
    <DiagnosticoCase
      key={turn}
      bench={bench}
      fault={checkFault(bench, turn)}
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
