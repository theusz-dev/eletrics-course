/*
 * Lesson 9.1: inside a PN junction. Holes on the P side, free electrons on
 * the N side and, between them, the depletion region with its fixed ions.
 * The applied voltage widens the region (reverse) or narrows it until the
 * carriers cross (forward); the current is the 1N4148 model of
 * diodo-modelo.ts, the same one the simulations use.
 */
import { useId, useState } from 'react';
import Viewer from '../../three/core/Viewer';
import { NBSP, formatNumber, formatSI } from '../m00/formato';
import { DIODES, depletionWidth, diodeCurrent } from './diodo-modelo';
import '../m00/widget.css';
import './juncao-pn.css';

const V_MIN = -10;
const V_MAX = 0.75;
const PRESETS = [-10, -2, 0, 0.4, 0.6, 0.7];

/** "+0,65 V", "−10 V", "0 V". */
function formatVolts(volts: number): string {
  if (volts === 0) return `0${NBSP}V`;
  return `${volts > 0 ? '+' : ''}${formatNumber(volts, 2)}${NBSP}V`;
}

function stateOf(current: number): { label: string; note: string; tone: 'ok' | 'warn' | 'danger' } {
  if (current < 0) {
    return {
      label: 'Bloqueia (polarização reversa)',
      note: 'O positivo está no lado N: a camada de depleção se alarga e só passa a corrente de fuga, de poucos nanoampères.',
      tone: 'danger',
    };
  }
  if (current < 1e-6) {
    return {
      label: 'Quase não conduz',
      note: 'A tensão aplicada ainda é pequena perto da barreira da junção. Quase nenhum portador consegue atravessar.',
      tone: 'danger',
    };
  }
  if (current < 1e-3) {
    return {
      label: 'Começando a conduzir',
      note: 'A barreira baixou o bastante para alguns portadores atravessarem. Repare como a corrente cresce depressa a cada 0,1 V.',
      tone: 'warn',
    };
  }
  return {
    label: 'Conduz (polarização direta)',
    note: 'A camada de depleção quase sumiu: elétrons passam do N para o P e lacunas do P para o N, e a corrente dispara.',
    tone: 'ok',
  };
}

export default function JuncaoPN({ poster }: { poster?: string }) {
  const id = useId();
  const [volts, setVolts] = useState(0);

  const current = diodeCurrent(volts, DIODES.signal);
  const width = depletionWidth(volts);
  const conducting = current >= 1e-6;
  const state = stateOf(current);

  // Carrier speed grows with the logarithm of the current.
  const speed = 8 + 9 * Math.max(0, Math.log10(current / 1e-6));
  const voltsText = formatVolts(volts);

  const summary = `Junção PN com ${voltsText} aplicados (lado P em relação ao lado N). ${state.label}. Camada de depleção com cerca de ${formatNumber(width, 2)} µm; corrente de ${formatSI(current, 'A')}.`;

  return (
    <section className="lw jpn" aria-labelledby={`${id}-titulo`}>
      <header className="lw__head">
        <p className="lw__kicker">Explore</p>
        <h3 id={`${id}-titulo`} className="lw__title">
          A junção PN por dentro
        </h3>
        <p className="lw__lead">
          Mude a tensão da fonte e acompanhe a camada de depleção, os portadores e a corrente.
          Tensão positiva quer dizer o positivo da fonte no lado P.
        </p>
      </header>

      <div className="lw__body">
        <Viewer
          part="pn-junction"
          props={{ volts, width, drift: conducting ? speed : 0 }}
          height={380}
          label="Junção PN por dentro"
          description={summary}
          poster={poster}
        />
        <ul className="jpn__key">
          <li>
            <span className="jpn__mark jpn__mark--hole" aria-hidden="true" />
            lacuna (lado P, anodo)
          </li>
          <li>
            <span className="jpn__mark jpn__mark--electron" aria-hidden="true" />
            elétron livre (lado N, catodo)
          </li>
          <li>
            <span className="jpn__mark jpn__mark--ion" aria-hidden="true" />
            íon fixo, na camada de depleção
          </li>
        </ul>

        <div className="jpn__side">
          <div className="lw__controls">
            <label className="lw__range">
              <span className="lw__range-head">
                <span>Tensão aplicada (P em relação a N)</span>
                <strong className="num">{voltsText}</strong>
              </span>
              <input
                type="range"
                min={V_MIN}
                max={V_MAX}
                step={0.05}
                value={volts}
                aria-valuetext={voltsText}
                onChange={(e) => setVolts(Number(e.target.value))}
              />
            </label>
            <div className="lw__choices" role="group" aria-label="Tensões prontas">
              {PRESETS.map((v) => (
                <button
                  key={v}
                  type="button"
                  className="lw__btn"
                  aria-pressed={Math.abs(volts - v) < 1e-9}
                  onClick={() => setVolts(v)}
                >
                  {formatVolts(v)}
                </button>
              ))}
            </div>
          </div>

          <div className="lw__output" aria-live="polite">
            <div className={`lw__status lw__status--${state.tone}`}>
              <span className="lw__status-dot" aria-hidden="true" />
              <div>
                <p>
                  <strong>{state.label}</strong>
                </p>
                <p className="lw__note">{state.note}</p>
              </div>
            </div>
            <div className="jpn__values">
              <div>
                <p className="lw__value-label">Corrente</p>
                <p className="lw__value jpn__value">{formatSI(current, 'A')}</p>
              </div>
              <div>
                <p className="lw__value-label">Camada de depleção</p>
                <p className="lw__value jpn__value">{formatNumber(width, 2)} µm</p>
              </div>
            </div>
            <p className="lw__note">
              Junção de silício de um diodo de sinal (tipo 1N4148). A largura da camada é a de uma
              junção típica, com 10¹⁶ átomos de impureza por cm³ de cada lado.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
