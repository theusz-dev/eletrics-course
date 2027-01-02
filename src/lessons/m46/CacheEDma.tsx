/*
 * Lesson 46.6: the data cache and the DMA see different copies of the same
 * buffer. Send and receive, with and without cache maintenance; then the
 * flash wait states that make the cache worth having.
 */
import { useId, useState } from 'react';
import { cacheScenario, effectiveMips, waitStates, type CacheFix, type Direction } from './cache';
import CaminhoDosBytes from './CaminhoDosBytes';
import { formatNumber } from '../m00/formato';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m46.css';

const ascii = (b: readonly (number | null)[]) =>
  b
    .map((x) =>
      x === null
        ? '·'
        : x === 0
          ? '0'
          : x === 0x0d
            ? '\\r'
            : x === 0x0a
              ? '\\n'
              : String.fromCharCode(x),
    )
    .join(' ');

export default function CacheEDma() {
  const titleId = useId();
  const mhzId = useId();
  const hitId = useId();
  const [dir, setDir] = useState<Direction>('envio');
  const [f, setF] = useState<CacheFix>({ clean: false, invalidate: false, noncacheable: false });
  const [mhz, setMhz] = useState(168);
  const [hit, setHit] = useState(0.9);
  const [step, setStep] = useState(0);
  const r = cacheScenario(dir, f);
  const at = Math.min(step, r.steps.length - 1);
  const turn = (d: Direction) => {
    setDir(d);
    setStep(0);
  };
  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Cache</p>
        <h3 className="lw__title" id={titleId}>
          O DMA lendo um dado velho
        </h3>
        <p className="lw__lead">
          Num Cortex-M7 com cache de dados write-back, a CPU enxerga a cache; o DMA enxerga só a
          RAM. Um buffer de 4 bytes, duas cópias possíveis.
        </p>
      </div>
      <div className="lw__body">
        <div className="emb__tabs" role="group" aria-label="Direção">
          <button
            type="button"
            className="lw__btn"
            aria-pressed={dir === 'envio'}
            onClick={() => turn('envio')}
          >
            Enviar pela UART com DMA
          </button>
          <button
            type="button"
            className="lw__btn"
            aria-pressed={dir === 'recepcao'}
            onClick={() => turn('recepcao')}
          >
            Receber pela UART com DMA
          </button>
        </div>
        <label className="lw__check">
          <input
            type="checkbox"
            checked={f.clean}
            onChange={(e) => setF({ ...f, clean: e.target.checked })}
          />
          Limpar a cache do buffer antes de o DMA ler (SCB_CleanDCache_by_Addr)
        </label>
        <label className="lw__check">
          <input
            type="checkbox"
            checked={f.invalidate}
            onChange={(e) => setF({ ...f, invalidate: e.target.checked })}
          />
          Invalidar a cache do buffer depois de o DMA escrever (SCB_InvalidateDCache_by_Addr)
        </label>
        <label className="lw__check">
          <input
            type="checkbox"
            checked={f.noncacheable}
            onChange={(e) => setF({ ...f, noncacheable: e.target.checked })}
          />
          Pôr o buffer numa região que a MPU marca como não cacheável
        </label>
        <CaminhoDosBytes
          step={r.steps[at]!}
          dir={dir}
          noncacheable={f.noncacheable}
          ascii={ascii}
        />
        <div className="m46__passos">
          <button
            type="button"
            className="lw__btn"
            disabled={at === 0}
            onClick={() => setStep(at - 1)}
          >
            Passo anterior
          </button>
          <span className="m46__muted" aria-live="polite">
            Passo {at + 1} de {r.steps.length}
          </span>
          <button
            type="button"
            className="lw__btn lw__btn--primary"
            disabled={at === r.steps.length - 1}
            onClick={() => setStep(at + 1)}
          >
            Próximo passo
          </button>
        </div>
        <div className="emb__scroll" tabIndex={0} role="region" aria-label="Passo a passo">
          <table className="emb__table">
            <thead>
              <tr>
                <th scope="col">Passo</th>
                <th scope="col">Cache</th>
                <th scope="col">RAM</th>
              </tr>
            </thead>
            <tbody>
              {r.steps.map((s, i) => (
                <tr key={i} className={i === at ? 'm46__tr--on' : undefined}>
                  <th scope="row">{s.text}</th>
                  <td className="emb__mono">
                    {ascii(s.cache)}
                    {s.dirty ? ' (suja)' : ''}
                  </td>
                  <td className="emb__mono">{ascii(s.ram)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p
          className={`lw__status ${r.ok ? 'lw__status--ok' : 'lw__status--danger'}`}
          data-correto={r.ok ? 'sim' : 'nao'}
          aria-live="polite"
        >
          <span className="lw__status-dot" aria-hidden="true" />
          <span>
            {dir === 'envio' ? 'A UART mandou' : 'O firmware leu'}: {ascii(r.got)}.{' '}
            {r.ok ? 'Certo.' : `Errado: devia ser ${ascii(r.expected)}.`}
          </span>
        </p>
        <h4>Por que existe cache: a flash é lenta</h4>
        <div className="lw__controls lw__controls--cols">
          <label className="lw__range" htmlFor={mhzId}>
            <span className="lw__range-head">
              <span>Clock do núcleo</span>
              <strong>{mhz} MHz</strong>
            </span>
            <input
              id={mhzId}
              type="range"
              min={16}
              max={168}
              step={8}
              value={mhz}
              onChange={(e) => setMhz(Number(e.target.value))}
            />
          </label>
          <label className="lw__field" htmlFor={hitId}>
            <span className="lw__legend">Acerto do acelerador de flash</span>
            <select id={hitId} value={hit} onChange={(e) => setHit(Number(e.target.value))}>
              {[0, 0.5, 0.9, 0.98].map((h) => (
                <option key={h} value={h}>
                  {h === 0 ? 'desligado' : `${formatNumber(h * 100, 0)} % das buscas`}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="emb__tiles">
          <p className="emb__tile">
            <span>Estados de espera da flash</span>
            <strong data-espera={waitStates(mhz)}>{waitStates(mhz)}</strong>
          </p>
          <p className="emb__tile">
            <span>Milhões de instruções por segundo, efetivos</span>
            <strong data-mips={effectiveMips(mhz, hit)}>
              {formatNumber(effectiveMips(mhz, hit), 1)}
            </strong>
          </p>
        </div>
      </div>
    </section>
  );
}
