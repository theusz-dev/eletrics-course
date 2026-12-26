/*
 * Lesson 29.4: an encoder on the conveyor, counted by the program once per
 * scan and by the high-speed counter. Draws channels A and B with the
 * instants the program reads the input.
 */
import { useId, useState } from 'react';
import { formatNumber } from '../m00/formato';
import {
  channelA,
  channelB,
  countByHsc,
  countByScan,
  HSC_MAX_HZ,
  maxScanHz,
  pulseRate,
  travelMm,
  truePulses,
} from './encoder';
import { Choices, Head, Readout, Slider } from './ui';
import '../m00/widget.css';
import './m29.css';

const PPRS = [50, 100, 360, 1000, 2500] as const;
const SCANS = [2, 5, 10, 20] as const;
const W = 480;

export default function ContagemRapida() {
  const titleId = useId();
  const [speed, setSpeed] = useState(0.1);
  const [ppr, setPpr] = useState<number>(100);
  const [scanMs, setScanMs] = useState<number>(10);
  const setup = { speed, ppr, scanMs };
  const { rpm, hz } = pulseRate(setup);
  const real = truePulses(setup);
  const byScan = countByScan(setup);
  const byHsc = countByHsc(setup);
  const lost = real - byScan;

  // About 4 scans or 3 pulse periods, whichever is longer, but never more
  // than 40 periods: the drawing would turn into a solid band.
  const span = Math.min(
    Math.max((4 * scanMs) / 1000, hz > 0 ? 3 / hz : 0.04),
    hz > 0 ? 40 / hz : 1,
  );
  const samples = 1200;
  const wave = (fn: (t: number, hz: number) => boolean, y0: number) =>
    Array.from({ length: samples + 1 }, (_, i) => {
      const t = (i / samples) * span;
      return `${(i / samples) * (W - 20) + 10},${fn(t, hz) ? y0 : y0 + 26}`;
    }).join(' ');
  const reads = [];
  for (let t = 0.37 * (scanMs / 1000); t < span; t += scanMs / 1000) reads.push(t);

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <Head
        id={titleId}
        kicker="Encoder e contagem rápida"
        title="Quantos pulsos o programa consegue contar"
        lead="Um encoder num rolo de 200 mm de circunferência mede a correia. Em 1 segundo, compare os pulsos que existiram com os que o programa contou lendo a entrada a cada varredura e com os do contador rápido."
      />
      <div className="lw__body">
        <Slider
          label="Velocidade da correia"
          value={speed}
          min={0.05}
          max={2}
          step={0.05}
          unit="m/s"
          decimals={2}
          onChange={setSpeed}
        />
        <Choices
          legend="Pulsos por volta do encoder"
          value={ppr}
          options={PPRS.map((p) => ({ value: p, label: formatNumber(p, 0) }))}
          onChange={setPpr}
        />
        <Choices
          legend="Tempo de varredura"
          value={scanMs}
          options={SCANS.map((s) => ({ value: s, label: `${s} ms` }))}
          onChange={setScanMs}
        />
        <svg
          viewBox={`0 0 ${W} 120`}
          className="m29__ondas"
          role="img"
          aria-label={`Canais A e B a ${formatNumber(hz, 0)} Hz e as leituras do programa a cada ${scanMs} ms.`}
        >
          <text x="2" y="20">
            A
          </text>
          <polyline points={wave(channelA, 10)} className="m29__onda" />
          <text x="2" y="62">
            B
          </text>
          <polyline points={wave(channelB, 52)} className="m29__onda m29__onda--b" />
          {reads.map((t) => (
            <line
              key={t}
              x1={(t / span) * (W - 20) + 10}
              x2={(t / span) * (W - 20) + 10}
              y1="4"
              y2="90"
              className="m29__leitura"
            />
          ))}
          <text x={W - 10} y="112" textAnchor="end">
            {formatNumber(span * 1000, 1)} ms · linhas tracejadas: leituras do programa
          </text>
        </svg>
        <div className="m29__readouts">
          <Readout label="Rotação do encoder">{formatNumber(rpm, 0)} rpm</Readout>
          <Readout label="Frequência do canal A" data="frequencia">
            {formatNumber(hz, 0)} Hz
          </Readout>
          <Readout label="Pulsos em 1 s">{formatNumber(real, 0)}</Readout>
          <Readout label="Contados pelo programa" data="programa">
            {formatNumber(byScan, 0)}
          </Readout>
          <Readout label="Contados pelo contador rápido" data="hsc">
            {byHsc === undefined ? 'acima do limite' : formatNumber(byHsc, 0)}
          </Readout>
        </div>
        <div role="status">
          {lost > 1 ? (
            <p className="lw__status lw__status--danger">
              O programa perdeu {formatNumber(lost, 0)} pulsos: acha que a correia andou{' '}
              {formatNumber(travelMm(byScan, ppr), 0)} mm, e ela andou{' '}
              {formatNumber(travelMm(real, ppr), 0)} mm. Acima de uns{' '}
              {formatNumber(maxScanHz(scanMs), 0)} Hz a varredura não acompanha.
            </p>
          ) : (
            <p className="lw__status lw__status--ok">
              O programa acompanha: cada nível alto e cada nível baixo duram mais que uma varredura.
            </p>
          )}
          {byHsc === undefined && (
            <p className="lw__status lw__status--warn">
              Mais de {formatNumber(HSC_MAX_HZ / 1000, 0)} kHz: além do limite típico do contador
              rápido. Use um encoder com menos pulsos.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
