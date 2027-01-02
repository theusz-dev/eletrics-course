/*
 * Lesson 46.9: the workshop bench. Pick a version and some shortcuts, and
 * the bench runs 52 test signals against the reference filter, reporting
 * cycles and whether the output is bit-for-bit the same.
 */
import { useId, useState } from 'react';
import {
  FILTERS,
  SAFE,
  VERSIONS,
  coefficients,
  compare,
  cpuShare,
  cyclesPerSample,
  worstAccumulator,
  type FilterKind,
  type FirOptions,
  type Version,
} from './fir';
import { formatNumber } from '../m00/formato';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m46.css';

export default function BancadaDeCiclos() {
  const titleId = useId();
  const fId = useId();
  const tId = useId();
  const vId = useId();
  const [kind, setKind] = useState<FilterKind>('passa-baixas');
  const [taps, setTaps] = useState(32);
  const [version, setVersion] = useState<Version>('o2');
  const [o, setO] = useState<FirOptions>(SAFE);
  const eq = compare(kind, taps, o);
  const cycles = cyclesPerSample(version, taps);
  const worst = worstAccumulator(coefficients(kind, taps));
  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Oficina</p>
        <h3 className="lw__title" id={titleId}>
          Bancada de ciclos e equivalência
        </h3>
        <p className="lw__lead">
          Cada otimização precisa provar duas coisas: que ficou mais rápida e que dá exatamente o
          mesmo resultado. A bancada roda 50 sinais aleatórios e 2 sinais de pior caso contra a
          versão de referência.
        </p>
      </div>
      <div className="lw__body">
        <div className="lw__controls lw__controls--cols">
          <label className="lw__field" htmlFor={fId}>
            <span className="lw__legend">Filtro</span>
            <select id={fId} value={kind} onChange={(e) => setKind(e.target.value as FilterKind)}>
              {(Object.keys(FILTERS) as FilterKind[]).map((k) => (
                <option key={k} value={k}>
                  {FILTERS[k]}
                </option>
              ))}
            </select>
          </label>
          <label className="lw__field" htmlFor={tId}>
            <span className="lw__legend">Coeficientes</span>
            <select id={tId} value={taps} onChange={(e) => setTaps(Number(e.target.value))}>
              {[30, 32, 64].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <label className="lw__field" htmlFor={vId}>
            <span className="lw__legend">Versão</span>
            <select
              id={vId}
              value={version}
              onChange={(e) => setVersion(e.target.value as Version)}
            >
              {VERSIONS.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <fieldset className="lw__group">
          <legend className="lw__legend">Atalhos tentadores</legend>
          <label className="lw__check">
            <input
              type="checkbox"
              checked={o.acc32}
              onChange={(e) => setO({ ...o, acc32: e.target.checked })}
            />
            Acumular em 32 bits (smlad) em vez de 64 (smlald)
          </label>
          <label className="lw__check">
            <input
              type="checkbox"
              checked={o.noSaturation}
              onChange={(e) => setO({ ...o, noSaturation: e.target.checked })}
            />
            Pular a saturação no fim e guardar só os 16 bits de baixo
          </label>
          <label className="lw__check">
            <input
              type="checkbox"
              checked={o.unrollNoTail}
              onChange={(e) => setO({ ...o, unrollNoTail: e.target.checked })}
            />
            Desenrolar por 4 sem tratar os coeficientes que sobram
          </label>
        </fieldset>
        <div className="emb__tiles">
          <p className="emb__tile">
            <span>Ciclos por amostra</span>
            <strong data-ciclos={cycles}>{formatNumber(cycles, 0)}</strong>
          </p>
          <p className="emb__tile">
            <span>CPU a 48 kHz, 80 MHz</span>
            <strong>{formatNumber(cpuShare(cycles, 48000, 80) * 100, 1)} %</strong>
          </p>
          <p className={`emb__tile ${worst > 1 ? 'emb__tile--warn' : ''}`}>
            <span>Pior acumulador, em relação ao limite de 32 bits</span>
            <strong>{formatNumber(worst * 100, 0)} %</strong>
          </p>
          <p className={`emb__tile ${eq.ok ? 'emb__tile--ok' : 'emb__tile--danger'}`}>
            <span>Igual à referência</span>
            <strong data-equivalente={eq.ok ? 'sim' : 'nao'}>
              {eq.ok
                ? `sim, nos ${eq.signals} sinais`
                : `não: ${formatNumber(eq.mismatches, 0)} amostras erradas`}
            </strong>
          </p>
        </div>
        {eq.first && (
          <p className="lw__status lw__status--danger" role="status">
            <span className="lw__status-dot" aria-hidden="true" />
            <span>
              Primeira diferença: sinal {eq.first.signal + 1}
              {eq.first.signal >= 50 ? ' (pior caso)' : ''}, amostra {eq.first.sample}: saiu{' '}
              {formatNumber(eq.first.got, 0)}, devia ser {formatNumber(eq.first.want, 0)}.
            </span>
          </p>
        )}
      </div>
    </section>
  );
}
