/*
 * Lesson 29.7: twenty boxes stopping at the pick-up point, with one speed or
 * with a slow-down sensor and a second speed.
 */
import { useId, useMemo, useState } from 'react';
import { formatNumber } from '../m00/formato';
import { DEFAULT_STOP, stopMany, V_NOMINAL, F_NOMINAL, type StopSetup } from './parada';
import { Check, Head, Readout, Slider } from './ui';
import '../m00/widget.css';
import './m29.css';

const W = 480;

export default function ParadaNaEsteira() {
  const titleId = useId();
  const [s, setS] = useState<StopSetup>(DEFAULT_STOP);
  const r = useMemo(() => stopMany(s), [s]);
  const set = (patch: Partial<StopSetup>) => setS((v) => ({ ...v, ...patch }));
  const lo = Math.min(...r.stops);
  const hi = Math.max(...r.stops);
  // Zoom on the stops, at least 20 mm wide.
  const mid = (lo + hi) / 2;
  const half = Math.max(10, (hi - lo) * 0.75);
  const x = (mm: number) => 20 + ((mm - (mid - half)) / (2 * half)) * (W - 40);
  const ok = r.spread <= 2;

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <Head
        id={titleId}
        kicker="Inversor comandado pelo CLP"
        title="Parar a caixa no ponto do robô"
        lead="Quando a caixa chega ao sensor S2, o CLP tira o comando de girar e o inversor desacelera pela rampa. O robô precisa de todas as caixas no mesmo ponto, com no máximo 2 mm de diferença entre elas."
      />
      <div className="lw__body">
        <div className="lw__controls lw__controls--cols">
          <Slider
            label="Velocidade de trabalho"
            value={s.fast}
            min={10}
            max={60}
            step={5}
            unit="Hz"
            onChange={(v) => set({ fast: v })}
            text={`${s.fast} Hz · ${formatNumber((s.fast / F_NOMINAL) * V_NOMINAL, 0)} mm/s`}
          />
          <Slider
            label="Rampa de desaceleração (60 Hz a 0)"
            value={s.decel}
            min={0.2}
            max={3}
            step={0.1}
            unit="s"
            decimals={1}
            onChange={(v) => set({ decel: v })}
          />
          <Slider
            label="Tempo de varredura do CLP"
            value={s.scanMs}
            min={1}
            max={30}
            step={1}
            unit="ms"
            onChange={(v) => set({ scanMs: v })}
          />
          <Check
            label="Usar o sensor S1 e a segunda velocidade"
            checked={s.twoSpeeds}
            onChange={(v) => set({ twoSpeeds: v })}
          />
          {s.twoSpeeds && (
            <>
              <Slider
                label="Segunda velocidade (lenta)"
                value={s.slow}
                min={2}
                max={30}
                step={1}
                unit="Hz"
                onChange={(v) => set({ slow: v })}
                text={`${s.slow} Hz · ${formatNumber((s.slow / F_NOMINAL) * V_NOMINAL, 0)} mm/s`}
              />
              <Slider
                label="Distância de S1 até S2"
                value={s.slowDistance}
                min={50}
                max={600}
                step={10}
                unit="mm"
                onChange={(v) => set({ slowDistance: v })}
              />
            </>
          )}
        </div>
        <svg
          viewBox={`0 0 ${W} 90`}
          className="m29__grafico"
          role="img"
          aria-label={`Vinte caixas pararam entre ${formatNumber(lo, 1)} e ${formatNumber(hi, 1)} mm depois do sensor S2.`}
        >
          <line x1={20} x2={W - 20} y1={60} y2={60} className="m29__grade" />
          {r.stops.map((p, i) => (
            <line key={i} x1={x(p)} x2={x(p)} y1={22} y2={58} className="m29__parada" />
          ))}
          <text x={20} y={78}>
            {formatNumber(mid - half, 1)} mm
          </text>
          <text x={W - 20} y={78} textAnchor="end">
            {formatNumber(mid + half, 1)} mm
          </text>
          <text x={W / 2} y={14} textAnchor="middle">
            onde a frente de cada caixa parou, depois do sensor S2
          </text>
        </svg>
        <div className="m29__readouts">
          <Readout label="Parada média depois de S2" data="media">
            {formatNumber(r.mean, 1)} mm
          </Readout>
          <Readout label="Diferença entre caixas" data="dispersao">
            {formatNumber(r.spread, 1)} mm
          </Readout>
          <Readout label="Velocidade ao chegar em S2">{formatNumber(r.arrival, 0)} mm/s</Readout>
        </div>
        <div role="status">
          {r.tripRisk && (
            <p className="lw__status lw__status--warn">
              Rampa curta: na desaceleração o motor devolve energia e, sem resistor de frenagem, o
              inversor tende a desarmar por sobretensão no barramento.
            </p>
          )}
          {s.twoSpeeds && r.arrival > (s.slow / F_NOMINAL) * V_NOMINAL * 1.05 && (
            <p className="lw__status lw__status--danger">
              S1 está perto demais de S2: a correia ainda não chegou à velocidade lenta quando a
              caixa alcança S2.
            </p>
          )}
          <p
            className={`lw__status ${ok ? 'lw__status--ok' : 'lw__status--danger'}`}
            data-dentro={ok ? 'sim' : 'nao'}
          >
            {ok
              ? 'Dentro dos 2 mm: o robô pega todas. A média se acerta mudando o sensor ou a posição do robô de lugar.'
              : 'Mais de 2 mm entre as caixas: a média se acerta mudando o sensor de lugar, mas a diferença não.'}
          </p>
        </div>
      </div>
    </section>
  );
}
