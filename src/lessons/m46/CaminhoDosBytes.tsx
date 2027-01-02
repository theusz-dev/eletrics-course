/*
 * Lesson 46.6: the CPU, the cache, the RAM and the DMA, with the copy of the
 * buffer each memory holds at one step. The path in use is lit.
 */
import type { CacheStep, Direction } from './cache';

export interface CaminhoProps {
  step: CacheStep;
  dir: Direction;
  noncacheable: boolean;
  ascii: (b: readonly (number | null)[]) => string;
}

function Box({ x, w, title, on }: { x: number; w: number; title: string; on: boolean }) {
  return (
    <g className={`m46__caixa${on ? ' m46__caixa--on' : ''}`}>
      <rect x={x} y={56} width={w} height={78} rx={9} />
      <text x={x + w / 2} y={80}>
        {title}
      </text>
    </g>
  );
}

export default function CaminhoDosBytes({ step, dir, noncacheable, ascii }: CaminhoProps) {
  const { who } = step;
  const stale = step.cache.some((c, i) => c !== null && c !== step.ram[i]);
  const cells = (x: number, bytes: readonly (number | null)[], bad: boolean) =>
    bytes.map((b, i) => (
      <g key={i} className={`m46__byte${bad ? ' m46__byte--difere' : ''}`}>
        <rect x={x + i * 31} y={92} width={28} height={28} rx={5} />
        <text x={x + i * 31 + 14} y={111}>
          {ascii([b])}
        </text>
      </g>
    ));
  const cpuOn = who === 'cpu';
  const dmaOn = who === 'dma';
  // A CPU read that misses, a clean and a first load all cross cache and RAM.
  const fill = !noncacheable && (who === 'cache' || (cpuOn && dir === 'recepcao' && !stale));
  const wire = (d: string, on: boolean, back: boolean) => (
    <g className={`m46__fio${on ? ' m46__fio--on' : ''}`}>
      <path d={d} />
      {on && <path d={d} className={`m46__fio-fluxo${back ? ' m46__fio-fluxo--volta' : ''}`} />}
    </g>
  );
  return (
    <div className="emb__scroll" tabIndex={0} role="region" aria-label="Caminho dos bytes">
      <svg
        className="m46__caminho"
        viewBox="0 0 700 150"
        role="img"
        aria-label={`Cache: ${ascii(step.cache)}${step.dirty ? ', suja' : ''}. RAM: ${ascii(step.ram)}. ${step.text}`}
      >
        {!noncacheable && wire('M78 95 H118', cpuOn, dir === 'recepcao')}
        {!noncacheable && wire('M266 95 H326', fill, !step.text.includes('Clean'))}
        {noncacheable &&
          wire('M43 56 V34 Q43 24 53 24 H390 Q400 24 400 34 V56', cpuOn, dir === 'recepcao')}
        {wire('M474 95 H526', dmaOn, dir === 'recepcao')}
        {wire('M592 95 H626', dmaOn, dir === 'recepcao')}
        <Box x={8} w={70} title="CPU" on={cpuOn} />
        <g className={noncacheable ? 'm46__apagado' : undefined}>
          <Box
            x={118}
            w={148}
            title={step.dirty ? 'Cache (suja)' : 'Cache'}
            on={!noncacheable && (cpuOn || who === 'cache')}
          />
          {cells(131, step.cache, stale)}
        </g>
        <Box x={326} w={148} title="RAM" on={dmaOn || fill || (noncacheable && cpuOn)} />
        {cells(339, step.ram, stale)}
        <Box x={526} w={66} title="DMA" on={dmaOn} />
        <Box x={626} w={66} title="UART" on={dmaOn} />
        {stale && (
          <text x={296} y={50} className="m46__difere">
            as duas cópias estão diferentes
          </text>
        )}
      </svg>
      <p className="m46__muted m46__caminho-texto">{step.text}</p>
    </div>
  );
}
