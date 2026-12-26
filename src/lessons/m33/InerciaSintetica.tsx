/*
 * Lesson 33.9: the same 3.000 MW trip of lesson 33.6, on a grid where part of
 * the generation comes through converters (wind and solar). Their rotors do
 * not hold the frequency by themselves, so the inertia shrinks; a fast
 * frequency response in the converters ("synthetic inertia") gives it back.
 */
import { useId, useMemo, useState } from 'react';
import { formatNumber } from '../m00/formato';
import { simulateFrequency } from './frequencia';
import { GraficoFrequencia } from './GraficoFrequencia';
import '../m00/widget.css';
import './m33.css';

export default function InerciaSintetica() {
  const titleId = useId();
  const [share, setShare] = useState(0.6);
  const [ffr, setFfr] = useState(false);
  const base = useMemo(() => simulateFrequency({ converterShare: 0 }), []);
  const run = useMemo(() => simulateFrequency({ converterShare: share, ffr }), [share, ffr]);
  const state = run.shed > 0 ? 'corte' : run.nadir < 59.5 ? 'baixa' : 'ok';

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Rede com muito vento e sol</p>
        <h3 className="lw__title" id={titleId}>
          A inércia que falta
        </h3>
        <p className="lw__lead">
          A mesma perda de 3.000 MW numa rede de 80 GW. Aumente a parte da energia que vem por
          conversores. A linha tracejada é a rede só com máquinas girando.
        </p>
      </div>
      <div className="lw__body">
        <label className="lw__group">
          <span className="lw__legend">Geração por conversores (eólica e solar)</span>
          <input
            type="range"
            min={0}
            max={0.8}
            step={0.05}
            value={share}
            onChange={(e) => setShare(Number(e.target.value))}
          />
          <output>{formatNumber(share * 100, 0)} %</output>
        </label>
        <label className="lw__check">
          <input type="checkbox" checked={ffr} onChange={(e) => setFfr(e.target.checked)} />
          Resposta rápida de frequência nos conversores (inércia sintética)
        </label>
        <GraficoFrequencia
          run={run}
          ghost={base}
          label={`Com ${formatNumber(share * 100, 0)} % da geração por conversores, a frequência cai a ${formatNumber(run.nadir, 2)} Hz; só com máquinas girando, cairia a ${formatNumber(base.nadir, 2)} Hz.`}
        />
        <div className="m33__numeros">
          <p className="m33__numero">
            <span>Inércia efetiva</span>
            <strong>{formatNumber(run.hEff, 1)} s</strong>
          </p>
          <p className="m33__numero">
            <span>Taxa de queda inicial</span>
            <strong data-rocof>{formatNumber(run.rocof, 2)} Hz/s</strong>
          </p>
          <p className="m33__numero">
            <span>Nadir</span>
            <strong data-nadir>{formatNumber(run.nadir, 2)} Hz</strong>
          </p>
          <p className="m33__numero">
            <span>Estágios de corte de carga</span>
            <strong data-corte>{run.shed}</strong>
          </p>
        </div>
        <div role="status" data-estado={state}>
          {state === 'corte' ? (
            <p className="lw__status lw__status--danger">
              <strong>Corte de carga.</strong> Com pouca inércia e pouca reserva nas máquinas
              girando, a mesma perda derruba a frequência abaixo de 58,5 Hz.
            </p>
          ) : state === 'baixa' ? (
            <p className="lw__status lw__status--warn">
              <strong>Queda mais funda e mais rápida.</strong> A frequência desce{' '}
              {formatNumber(run.rocof / base.rocof, 1)} vezes mais rápido do que na rede só com
              máquinas.
            </p>
          ) : (
            <p className="lw__status lw__status--ok">
              A rede segurou a perda: nadir de {formatNumber(run.nadir, 2)} Hz.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
