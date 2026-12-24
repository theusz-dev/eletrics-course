/*
 * Lesson 23.1: a voltage on a decibel scale with the typical levels, and two
 * tones to hear what a step of 3, 6, 10 or 20 dB sounds like.
 */
import { useId, useRef, useState } from 'react';
import { formatNumber, formatSI } from '../m00/formato';
import Faixa from '../m17/Faixa';
import { LEVELS, fromDb, nearestLevel, toDbu, toDbv } from './decibel';
import '../m00/widget.css';
import './m23.css';

const MIN = 0.001;
const MAX = 30;
const position = (volts: number) => (Math.log10(volts / MIN) / Math.log10(MAX / MIN)) * 100;
const signed = (v: number) => `${v > 0 ? '+' : ''}${formatNumber(v, 0)}`;
const STEPS = [3, 6, 10, 20];

export default function EscalaDecibel() {
  const id = useId();
  const [log, setLog] = useState(Math.log10(0.316));
  const [step, setStep] = useState(6);
  const audio = useRef<AudioContext | null>(null);
  const volts = 10 ** log;
  const level = nearestLevel(volts);

  /** A tone, a short pause and the same tone `step` dB weaker. */
  const play = () => {
    const ctx = (audio.current ??= new AudioContext());
    void ctx.resume();
    [0.25, 0.25 * fromDb(-step)].forEach((amplitude, k) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const at = ctx.currentTime + 0.05 + k * 1.1;
      osc.frequency.value = 440;
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(amplitude, at + 0.03);
      gain.gain.setValueAtTime(amplitude, at + 0.8);
      gain.gain.linearRampToValueAtTime(0, at + 0.85);
      osc.connect(gain).connect(ctx.destination);
      osc.start(at);
      osc.stop(at + 0.9);
    });
  };

  return (
    <section className="lw" aria-labelledby={`${id}-titulo`}>
      <header className="lw__head">
        <p className="lw__kicker">Escala</p>
        <h3 id={`${id}-titulo`} className="lw__title">
          Volts e decibéis
        </h3>
        <p className="lw__lead">
          Arraste a tensão eficaz do sinal e veja onde ela fica entre os níveis típicos.
        </p>
      </header>
      <div className="lw__body">
        <div className="db-scale" aria-hidden="true">
          {LEVELS.map((l) => (
            <span
              key={l.id}
              className={`db-scale__mark${l === level ? ' is-near' : ''}`}
              style={{ left: `${position(l.volts)}%` }}
            />
          ))}
          <span className="db-scale__cursor" style={{ left: `${position(volts)}%` }} />
        </div>
        <Faixa
          label="Tensão do sinal (eficaz)"
          value={log}
          shown={formatSI(volts, 'V', 2)}
          min={Math.log10(MIN)}
          max={Math.log10(MAX)}
          step={0.01}
          onChange={setLog}
        />
        <div className="lw__output" aria-live="polite">
          <div className="db-values">
            <div>
              <span className="lw__value-label">Em dBV (1 V = 0)</span>
              <span className="lw__value">{signed(toDbv(volts))} dBV</span>
            </div>
            <div>
              <span className="lw__value-label">Em dBu (0,775 V = 0)</span>
              <span className="lw__value">{signed(toDbu(volts))} dBu</span>
            </div>
          </div>
          <p className="lw__note">
            Nível típico mais próximo: <strong>{level.label}</strong>,{' '}
            {formatSI(level.volts, 'V', 2)}. {level.note}
          </p>
        </div>
        <fieldset className="lw__group">
          <legend className="lw__legend">Ouça um degrau em decibéis</legend>
          <div className="lw__choices">
            {STEPS.map((s) => (
              <label key={s} className="lw__choice">
                <input
                  type="radio"
                  name={`${id}-passo`}
                  checked={step === s}
                  onChange={() => setStep(s)}
                />
                {s} dB
              </label>
            ))}
          </div>
          <div>
            <button type="button" className="lw__btn lw__btn--primary" onClick={play}>
              Tocar os dois tons
            </button>
          </div>
          <p className="lw__note">
            Primeiro o tom forte, depois o mesmo tom {step} dB abaixo, com{' '}
            {formatNumber(fromDb(-step) * 100, 0)} % da tensão.
          </p>
        </fieldset>
      </div>
    </section>
  );
}
