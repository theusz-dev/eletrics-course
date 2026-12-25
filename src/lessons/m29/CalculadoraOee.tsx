/* Lesson 29.9: OEE of a shift, from the numbers the supervisory system keeps. */
import { useId, useState } from 'react';
import { formatNumber } from '../m00/formato';
import { DEFAULT_SHIFT, oee, type Shift } from './oee';
import { Head, Readout } from './ui';
import '../m00/widget.css';
import './m29.css';

const FIELDS: { key: keyof Shift; label: string; unit: string; max: number }[] = [
  { key: 'shift', label: 'Duração do turno', unit: 'min', max: 720 },
  { key: 'planned', label: 'Paradas planejadas (refeição, limpeza)', unit: 'min', max: 240 },
  {
    key: 'downtime',
    label: 'Paradas não planejadas (quebras, espera, troca de produto)',
    unit: 'min',
    max: 480,
  },
  { key: 'idealRate', label: 'Velocidade ideal da máquina', unit: 'peças/min', max: 1000 },
  { key: 'produced', label: 'Peças produzidas', unit: 'peças', max: 1_000_000 },
  { key: 'rejected', label: 'Peças refugadas ou retrabalhadas', unit: 'peças', max: 1_000_000 },
];

const pct = (v: number) => `${formatNumber(v * 100, 1)} %`;

export default function CalculadoraOee() {
  const titleId = useId();
  const [s, setS] = useState<Shift>(DEFAULT_SHIFT);
  const r = oee(s);
  const parts = [
    { label: 'Disponibilidade', value: r.availability, data: 'disponibilidade' },
    { label: 'Desempenho', value: r.performance, data: 'desempenho' },
    { label: 'Qualidade', value: r.quality, data: 'qualidade' },
  ];
  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <Head
        id={titleId}
        kicker="Indicador de produção"
        title="O OEE de um turno"
        lead="Os números vêm do supervisório: tempo parado, peças contadas e peças refugadas. O OEE mostra quanto do tempo planejado virou peça boa na velocidade ideal."
      />
      <div className="lw__body">
        <div className="lw__controls lw__controls--cols">
          {FIELDS.map((f) => (
            <label key={f.key} className="lw__field">
              <span>
                {f.label} ({f.unit})
              </span>
              <input
                type="number"
                inputMode="numeric"
                min={0}
                max={f.max}
                value={s[f.key]}
                onChange={(e) =>
                  setS({ ...s, [f.key]: Math.max(0, Math.min(f.max, Number(e.target.value) || 0)) })
                }
              />
            </label>
          ))}
        </div>
        <div className="m29__barras" aria-hidden="true">
          {parts.map((p) => (
            <div key={p.label}>
              <span>{p.label}</span>
              <span className="m29__barra">
                <span style={{ width: `${Math.min(100, p.value * 100)}%` }} />
              </span>
            </div>
          ))}
        </div>
        <div className="m29__readouts">
          {parts.map((p) => (
            <Readout key={p.label} label={p.label} data={p.data}>
              {pct(p.value)}
            </Readout>
          ))}
          <Readout label="OEE" data="oee">
            {pct(r.oee)}
          </Readout>
        </div>
        <p className="lw__formula">
          {formatNumber(r.running, 0)} min rodando de {formatNumber(r.plannedTime, 0)} planejados ·{' '}
          {formatNumber(r.good, 0)} peças boas de {formatNumber(r.running * s.idealRate, 0)}{' '}
          possíveis
        </p>
        <div role="status">
          {r.impossible && (
            <p className="lw__status lw__status--warn">
              Mais peças do que a velocidade ideal permite: a velocidade ideal cadastrada está
              baixa. Confira o valor de placa ou o melhor ciclo já medido.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
