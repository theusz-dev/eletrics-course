/*
 * Lesson 29.10: the sorting conveyor with a defect. The student runs the
 * line, watches where the parts go and the I/O LEDs, makes the tests and
 * names the defect.
 */
import { useEffect, useId, useRef, useState } from 'react';
import {
  BELT_END,
  EJECTOR_AT,
  FAULT_LABELS,
  INDUCTIVE_AT,
  initialLine,
  io,
  OPTICAL_AT,
  PART_LENGTH,
  SEQUENCE,
  stepLine,
  tally,
  TESTS,
  type Fault,
  type Line,
} from './separacao';
import { Choices, Head, IoLed, Readout } from './ui';
import { formatNumber } from '../m00/formato';
import '../m00/widget.css';
import './m29.css';

/** The service calls, in an order that does not give the answer away. */
export const CALLS: { id: string; label: string; fault: Fault; complaint: string }[] = [
  {
    id: 'boa',
    label: 'Linha boa',
    fault: 'nenhum',
    complaint: 'Referência: a linha funcionando como deve.',
  },
  {
    id: '1',
    label: 'Chamado 1',
    fault: 'indutivo-npn',
    complaint:
      'Depois da troca do sensor de metal, as peças de metal vão todas para a caixa de plástico.',
  },
  {
    id: '2',
    label: 'Chamado 2',
    fault: 'ar-baixo',
    complaint: 'O cilindro empurra, mas as peças de plástico passam direto.',
  },
  {
    id: '3',
    label: 'Chamado 3',
    fault: 'encoder-patinando',
    complaint: 'O cilindro empurra fora de hora, e às vezes acerta a peça errada.',
  },
  {
    id: '4',
    label: 'Chamado 4',
    fault: 'optico-sujo',
    complaint: 'De vez em quando uma peça de plástico chega à caixa de metal.',
  },
  {
    id: '5',
    label: 'Chamado 5',
    fault: 'bobina-aberta',
    complaint: 'O cilindro parou de empurrar. Nenhum alarme na IHM.',
  },
];

const STEP = 0.005;
const W = 480;
const x = (mm: number) => 20 + ((mm + 200) / (BELT_END + 260)) * (W - 40);

function Run({ call }: { call: (typeof CALLS)[number] }) {
  const [line, setLine] = useState<Line>(initialLine);
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState<ReadonlySet<string>>(new Set());
  const [guess, setGuess] = useState<Fault | ''>('');
  const [checked, setChecked] = useState(false);
  const lineRef = useRef(line);
  const state = io(line, call.fault);
  const t = tally(line);
  const finished = t.done >= SEQUENCE.length;

  useEffect(() => {
    if (!running) return;
    let last = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      let next = lineRef.current;
      for (let t = 0; t < dt; t += STEP) next = stepLine(next, call.fault, STEP);
      lineRef.current = next;
      setLine(next);
      if (next.parts.filter((p) => p.bin).length >= SEQUENCE.length) setRunning(false);
      else raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [running, call.fault]);

  const start = () => {
    if (finished) {
      lineRef.current = initialLine();
      setLine(lineRef.current);
      setRunning(true);
    } else setRunning(!running);
  };

  const metalBin = line.parts.filter((p) => p.bin === 'metal');
  const plasticBin = line.parts.filter((p) => p.bin === 'plastico');

  return (
    <>
      <p className="lw__note">
        <strong>Queixa:</strong> {call.complaint}
      </p>
      <div className="lw__controls">
        <button type="button" className="lw__btn lw__btn--primary" onClick={start}>
          {running
            ? 'Pausar'
            : finished
              ? 'Rodar de novo'
              : line.t > 0
                ? 'Continuar'
                : `Rodar ${SEQUENCE.length} peças`}
        </button>
      </div>
      <svg
        viewBox={`0 0 ${W} 150`}
        className="m29__esteira"
        role="img"
        aria-label={`Esteira de separação. ${t.done} de ${SEQUENCE.length} peças separadas, ${t.right} no lugar certo.`}
      >
        <rect
          x={x(-200)}
          y="80"
          width={x(BELT_END) - x(-200)}
          height="14"
          rx="7"
          className="m29__correia"
        />
        <line
          x1={x(OPTICAL_AT)}
          x2={x(OPTICAL_AT)}
          y1="40"
          y2="80"
          className="m29__feixe"
          data-on={state.sensorLeds.optical ? 'true' : undefined}
        />
        <text x={x(OPTICAL_AT)} y="34" textAnchor="middle">
          óptico
        </text>
        <rect
          x={x(INDUCTIVE_AT) - 5}
          y="46"
          width="10"
          height="20"
          className="m29__sens"
          data-on={state.sensorLeds.inductive ? 'true' : undefined}
        />
        <text x={x(INDUCTIVE_AT)} y="40" textAnchor="middle">
          indutivo
        </text>
        <rect
          x={x(EJECTOR_AT) - 14}
          y={12 + line.rod * 40}
          width="28"
          height="6"
          className="m29__placa"
        />
        <rect
          x={x(EJECTOR_AT) - 3}
          y="0"
          width="6"
          height={12 + line.rod * 40}
          className="m29__haste"
        />
        <rect x={x(EJECTOR_AT) - 26} y="112" width="52" height="30" className="m29__caixa" />
        <text x={x(EJECTOR_AT)} y="130" textAnchor="middle">
          plástico: {plasticBin.length}
        </text>
        <rect x={x(BELT_END) + 4} y="100" width="52" height="42" className="m29__caixa" />
        <text x={x(BELT_END) + 30} y="124" textAnchor="middle">
          metal: {metalBin.length}
        </text>
        {line.parts
          .filter((p) => !p.bin)
          .map((p) => (
            <rect
              key={p.id}
              x={x(p.x - PART_LENGTH)}
              y="62"
              width={x(p.x) - x(p.x - PART_LENGTH)}
              height="18"
              rx="3"
              className={p.material === 'metal' ? 'm29__peca-metal' : 'm29__peca-plastico'}
            />
          ))}
      </svg>
      <div className="m29__ios">
        <IoLed tag="I0" name="óptico" on={state.inputs.I0} />
        <IoLed tag="I1" name="indutivo" on={state.inputs.I1} />
        <IoLed tag="I2" name="cilindro recuado" on={state.inputs.I2} />
        <IoLed tag="I3" name="cilindro avançado" on={state.inputs.I3} />
        <IoLed tag="Q0" name="gira esteira" on={state.outputs.Q0} />
        <IoLed tag="Q1" name="válvula Y1" on={state.outputs.Q1} />
      </div>
      <div className="m29__readouts">
        <Readout label="Encoder">{formatNumber(line.count, 0)}</Readout>
        <Readout label="Peças vistas pelo óptico">{line.seen}</Readout>
        <Readout label="Metal na caixa de plástico" data="metal-errado">
          {t.metalInPlastic}
        </Readout>
        <Readout label="Plástico na caixa de metal" data="plastico-errado">
          {t.plasticInMetal}
        </Readout>
      </div>
      <fieldset className="lw__group">
        <legend className="lw__legend">Testes</legend>
        <ul className="m29__testes">
          {TESTS.map((test) => (
            <li key={test.id}>
              <button
                type="button"
                className="lw__btn"
                aria-expanded={done.has(test.id)}
                onClick={() => setDone(new Set([...done, test.id]))}
              >
                {test.label}
              </button>
              {done.has(test.id) && <p data-teste={test.id}>{test.result[call.fault]}</p>}
            </li>
          ))}
        </ul>
      </fieldset>
      {call.fault !== 'nenhum' && (
        <>
          <label className="lw__field">
            <span className="lw__legend">Qual é o defeito?</span>
            <select
              value={guess}
              onChange={(e) => {
                setGuess(e.target.value as Fault | '');
                setChecked(false);
              }}
            >
              <option value="">Escolha</option>
              {Object.entries(FAULT_LABELS).map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <div>
            <button
              type="button"
              className="lw__btn"
              disabled={!guess}
              onClick={() => setChecked(true)}
            >
              Conferir
            </button>
          </div>
          <div role="status">
            {checked &&
              (guess === call.fault ? (
                <p className="lw__status lw__status--ok">
                  <strong>Isso.</strong> Achado com medida, sem trocar peça no chute.
                </p>
              ) : (
                <p className="lw__status lw__status--danger">
                  Ainda não. Qual teste deu diferente da linha boa?
                </p>
              ))}
          </div>
        </>
      )}
    </>
  );
}

export default function OficinaSeparacao() {
  const titleId = useId();
  const [callId, setCallId] = useState(CALLS[0]!.id);
  const call = CALLS.find((c) => c.id === callId)!;
  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <Head
        id={titleId}
        kicker="Oficina"
        title="Esteira de separação: cinco chamados"
        lead="Rode a linha boa primeiro, para saber o que é normal. Depois abra cada chamado, rode, faça os testes e diga o defeito."
      />
      <div className="lw__body">
        <Choices
          legend="Linha"
          value={callId}
          options={CALLS.map((c) => ({ value: c.id, label: c.label }))}
          onChange={setCallId}
        />
        <Run key={callId} call={call} />
      </div>
    </section>
  );
}
