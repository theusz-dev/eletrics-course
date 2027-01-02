/*
 * Lesson 38.10: the fan controller on the bench. Pick a build, heat the
 * sensor, press the button, compare what the firmware reports with what the
 * bench instruments see, and name the bug.
 */
import { useEffect, useId, useState } from 'react';
import { formatNumber, formatSI } from '../m00/formato';
import { pwmPath } from './timer';
import { CASES, bench, type FanBug } from './ventoinha';
import Palco from '../embarcados/Palco';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m38.css';

export default function BancadaVentoinha({ poster }: { poster?: string }) {
  const titleId = useId();
  const buildId = useId();
  const tempId = useId();
  const [build, setBuild] = useState(0);
  const [temp, setTemp] = useState(30);
  const [presses, setPresses] = useState(0);
  const [time, setTime] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const c = build > 0 ? CASES[build - 1]! : null;
  const bug: FanBug = c ? c.bug : 'nenhum';
  const r = bench(bug, { temp, presses, time });
  const solved = CASES.filter((k) => answers[k.build] === k.answer).length;

  useEffect(() => {
    const t = window.setInterval(() => setTime((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [build]);

  const chosen = c ? answers[c.build] : undefined;

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Oficina</p>
        <h3 className="lw__title" id={titleId}>
          Sete firmwares de ventoinha com defeito
        </h3>
        <p className="lw__lead">
          Sensor de temperatura no ADC, PWM de 25 kHz na ventoinha, tacômetro por captura e um botão
          que alterna entre automático e máximo. Cada placa tem um bug clássico. Reproduza a queixa
          e diga qual é.
        </p>
      </div>
      <div className="lw__body">
        <Palco
          part="fan-bench"
          props={{ rpm: r.realRpm, temperature: temp, led: 1 }}
          label="A bancada da ventoinha"
          description={`Bancada com a placa de estudo, a ventoinha de 12 V a ${formatNumber(r.realRpm, 0)} rpm e o sensor no dissipador a ${temp} °C.`}
          poster={poster}
        />
        <label className="lw__field" htmlFor={buildId}>
          <span className="lw__legend">Firmware gravado</span>
          <select
            id={buildId}
            value={build}
            onChange={(e) => {
              setBuild(Number(e.target.value));
              setPresses(0);
              setTime(0);
            }}
          >
            <option value={0}>Versão de referência (sem defeito)</option>
            {CASES.map((k) => (
              <option key={k.build} value={k.build}>
                Placa {k.build}
                {answers[k.build] === k.answer ? ' (resolvida)' : ''}
              </option>
            ))}
          </select>
        </label>
        {c && (
          <p className="lw__note" data-queixa>
            <strong>Queixa:</strong> {c.complaint}
          </p>
        )}
        <label className="lw__range" htmlFor={tempId}>
          <span className="lw__range-head">
            <span>Temperatura real no sensor (soprador de ar quente)</span>
            <output className="emb__mono">{temp} °C</output>
          </span>
          <input
            id={tempId}
            type="range"
            min={20}
            max={50}
            value={temp}
            onChange={(e) => setTemp(Number(e.target.value))}
          />
        </label>
        <div className="m38__row">
          <button type="button" className="lw__btn" onClick={() => setPresses((p) => p + 1)}>
            Apertar o botão de modo
          </button>
          <span className="lw__note">
            Apertado {presses} {presses === 1 ? 'vez' : 'vezes'}
          </span>
        </div>
        <p className="emb__mono emb__scroll lw__note" data-serial>
          serial&gt; {r.log}
        </p>
        <p className="lw__legend">Osciloscópio no pino do PWM</p>
        <svg
          className="m38__svg"
          viewBox="0 0 640 90"
          role="img"
          aria-label={
            r.pwmHz
              ? `PWM de ${formatSI(r.pwmHz, 'Hz')} com ${Math.round(r.duty * 100)} %`
              : 'Linha reta em 0 V: nenhum PWM'
          }
        >
          <line className="m38__grid-line" x1={0} x2={640} y1={86} y2={86} />
          <path className="m38__wave" d={r.pwmHz ? pwmPath(r.duty, 5, 640, 90) : 'M0 86 L640 86'} />
          <text x={8} y={16}>
            {r.pwmHz
              ? `${formatSI(r.pwmHz, 'Hz')} · período ${formatSI(1 / r.pwmHz, 's')}`
              : 'sem sinal'}
          </text>
        </svg>
        <div className="emb__tiles">
          <p className="emb__tile">
            <span>Firmware: temperatura</span>
            <strong>{formatNumber(r.measuredTemp, 1)} °C</strong>
          </p>
          <p className="emb__tile">
            <span>Firmware: rpm</span>
            <strong data-rpm-firmware={r.shownRpm}>{formatNumber(r.shownRpm, 0)}</strong>
          </p>
          <p className="emb__tile">
            <span>Tacômetro de bancada</span>
            <strong data-rpm-real={r.realRpm}>{formatNumber(r.realRpm, 0)} rpm</strong>
          </p>
          <p className={`emb__tile ${r.audible ? 'emb__tile--warn' : ''}`}>
            <span>Som</span>
            <strong data-som={r.audible ? 'chiado' : 'normal'}>
              {r.realRpm === 0 ? 'parada' : r.audible ? 'chiado agudo' : 'só o ar'}
            </strong>
          </p>
        </div>
        {c && (
          <fieldset className="lw__group">
            <legend className="lw__legend">Qual é o defeito?</legend>
            <div className="lw__choices lw__choices--stack">
              {c.options.map((o, i) => (
                <label key={i} className="lw__choice">
                  <input
                    type="radio"
                    name={`ventoinha-${c.build}`}
                    checked={chosen === i}
                    onChange={() => setAnswers((a) => ({ ...a, [c.build]: i }))}
                  />
                  {o}
                </label>
              ))}
            </div>
          </fieldset>
        )}
        {c && chosen !== undefined && (
          <p
            className={`lw__status ${chosen === c.answer ? 'lw__status--ok' : 'lw__status--warn'}`}
            aria-live="polite"
            data-diagnostico={chosen === c.answer ? 'certo' : 'errado'}
          >
            <span className="lw__status-dot" aria-hidden="true" />
            {chosen === c.answer
              ? c.explain
              : 'Ainda não. Compare o que o firmware diz com o que os instrumentos da bancada medem.'}
          </p>
        )}
        <p className="lw__note" data-resolvidas={solved}>
          Placas resolvidas: {solved} de {CASES.length}
        </p>
      </div>
    </section>
  );
}
