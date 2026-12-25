/*
 * Lesson 27.4: the power-up sequence of the study board. Pick a board,
 * pick the moment (before the button, pressing it, 1 s and 10 s after),
 * tap the parts to measure their lines and find the first line that fails.
 */
import { useId, useState } from 'react';
import { formatNumber } from '../m00/formato';
import PlacaSvg from './PlacaSvg';
import {
  lineVolts,
  MEASURED,
  MOMENTS,
  SEQUENCE_FAULTS,
  supply,
  type BootFault,
  type Moment,
} from './ligacao';
import { NETS, PART, type NetId } from './placa';
import '../m00/widget.css';
import './m27.css';

const BOARDS: { id: string; fault: BootFault }[] = [
  { id: 'boa', fault: 'nenhum' },
  ...SEQUENCE_FAULTS.map((f, i) => ({ id: String(i + 1), fault: f.id })),
];

/** Time on the supply for each moment, with the button pressed at 5 s. */
const TIMES: Record<Moment, [number, number | undefined]> = {
  antes: [5, undefined],
  apertando: [5.2, 5],
  depois1: [6.4, 5],
  depois10: [15.4, 5],
};

const OK = 0.9;

export default function SequenciaDeLigacao() {
  const titleId = useId();
  const [board, setBoard] = useState('1');
  const [moment, setMoment] = useState<Moment>('antes');
  const [measured, setMeasured] = useState<NetId[]>([]);
  const [ref, setRef] = useState<string | undefined>();
  const [guess, setGuess] = useState('');
  const [checked, setChecked] = useState(false);

  const fault = BOARDS.find((b) => b.id === board)!.fault;
  const [t, press] = TIMES[moment];
  const amps = supply(fault, t, press, { volts: 4, limit: 2 }).amps;

  const measure = (r: string) => {
    setRef(r);
    const nets = Object.values(PART.get(r)!.pins).filter(
      (n): n is NetId => n !== 'GND' && MEASURED.includes(n),
    );
    setMeasured([...new Set([...measured, ...nets])]);
  };
  const chooseBoard = (id: string) => {
    setBoard(id);
    setMeasured([]);
    setRef(undefined);
    setGuess('');
    setChecked(false);
  };

  const p = ref ? PART.get(ref) : undefined;
  const nominal = (n: NetId) => NETS[n].volts ?? 0;
  const state = (n: NetId) => {
    const v = lineVolts(fault, moment, n);
    return v >= nominal(n) * OK ? 'sim' : v === 0 ? 'nao' : undefined;
  };
  const answer = SEQUENCE_FAULTS.find((f) => f.id === fault);

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Sequência de ligação</p>
        <h3 className="lw__title" id={titleId}>
          Ache a primeira linha que não subiu
        </h3>
        <p className="lw__lead">
          A fonte está no conector da bateria, em 4 V. Escolha o momento, toque nos capacitores e
          nas bobinas para medir as linhas e compare com a ordem da placa boa.
        </p>
      </div>
      <div className="lw__body">
        <fieldset className="lw__group">
          <legend className="lw__legend">Placa</legend>
          <div className="lw__choices">
            {BOARDS.map((b) => (
              <label key={b.id} className="lw__choice">
                <input
                  type="radio"
                  name={`${titleId}-placa`}
                  checked={board === b.id}
                  onChange={() => chooseBoard(b.id)}
                />
                {b.id === 'boa' ? 'Placa boa' : `Placa ${b.id}`}
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset className="lw__group">
          <legend className="lw__legend">Momento da medida</legend>
          <div className="lw__choices lw__choices--stack">
            {MOMENTS.map((m) => (
              <label key={m.id} className="lw__choice">
                <input
                  type="radio"
                  name={`${titleId}-momento`}
                  checked={moment === m.id}
                  onChange={() => setMoment(m.id)}
                />
                {m.label}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="m27__grid">
          <PlacaSvg
            label="Placa de estudo vista de cima. Cada peça é um ponto de medida: o multímetro mede as linhas ligadas a ela."
            selected={ref}
            onSelect={measure}
            describe={(part) => `Medir em ${part.ref}, ${part.name}`}
          />
          <div className="m27__card" aria-live="polite">
            <p>
              Fonte:{' '}
              <strong className="m27__mono" data-corrente>
                {formatNumber(amps, 3)} A
              </strong>
            </p>
            {p ? (
              <>
                <h4>
                  Multímetro em {p.ref}: {p.name}
                </h4>
                {Object.values(p.pins)
                  .filter((n): n is NetId => n !== 'GND' && MEASURED.includes(n))
                  .map((n) => (
                    <p key={n} className="m27__pino">
                      <code>{n}</code>
                      <strong className="m27__mono" data-leitura={n}>
                        {formatNumber(lineVolts(fault, moment, n), 2)} V
                      </strong>
                    </p>
                  ))}
                {Object.values(p.pins).every((n) => n === 'GND' || !MEASURED.includes(n)) && (
                  <p>Nenhuma linha da sequência passa por esta peça.</p>
                )}
              </>
            ) : (
              <p>Toque numa peça para medir.</p>
            )}
          </div>
        </div>
        <div className="lw__group">
          <span className="lw__legend">Linhas medidas neste momento, na ordem em que ligam</span>
          <div className="m27__trilhos">
            {MEASURED.map((n) => {
              const seen = measured.includes(n);
              return (
                <div key={n} className="m27__trilho" data-on={seen ? state(n) : undefined}>
                  <span>{n}</span>
                  <span>{seen ? `${formatNumber(lineVolts(fault, moment, n), 2)} V` : '—'}</span>
                </div>
              );
            })}
          </div>
        </div>
        {board !== 'boa' && (
          <>
            <label className="lw__field">
              <span className="lw__legend">Qual peça você trocaria na placa {board}?</span>
              <select
                value={guess}
                onChange={(e) => {
                  setGuess(e.target.value);
                  setChecked(false);
                }}
              >
                <option value="">Escolha</option>
                {SEQUENCE_FAULTS.map((f) => (
                  <option key={f.answer} value={f.answer}>
                    {f.label}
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
                answer &&
                (guess === answer.answer ? (
                  <p className="lw__status lw__status--ok">
                    <strong>Isso.</strong> {answer.explanation}
                  </p>
                ) : (
                  <p className="lw__status lw__status--danger">
                    Ainda não. Meça as linhas na ordem, nos quatro momentos, e procure a primeira
                    que fica diferente da placa boa.
                  </p>
                ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
