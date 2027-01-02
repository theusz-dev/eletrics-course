/**
 * The clock tree of lesson 38.4 as a drawing: sources on the left, the PLL in
 * the middle, buses on the right. The active path is lit and moves; a stage
 * out of its limits turns red. The numbers also sit in the tiles below, so
 * the drawing is one image for screen readers.
 */
import { LIMITS, mhz, type ClockConfig, type ClockResult } from './clock';

interface BoxProps {
  x: number;
  y: number;
  w: number;
  h?: number;
  title: string;
  value: string;
  on?: boolean;
  bad?: boolean;
}

function Box({ x, y, w, h = 44, title, value, on = true, bad = false }: BoxProps) {
  return (
    <g className={`m38__no${on ? ' m38__no--on' : ''}${bad ? ' m38__no--ruim' : ''}`}>
      <rect x={x} y={y} width={w} height={h} rx={8} />
      <text x={x + w / 2} y={y + 17} className="m38__no-titulo">
        {title}
      </text>
      <text x={x + w / 2} y={y + 34} className="m38__no-valor">
        {value}
      </text>
    </g>
  );
}

function Wire({ d, on, bad = false }: { d: string; on: boolean; bad?: boolean }) {
  return (
    <g className={`m38__via${on ? ' m38__via--on' : ''}${bad ? ' m38__via--ruim' : ''}`}>
      <path d={d} />
      {on && <path d={d} className="m38__via-fluxo" />}
    </g>
  );
}

export default function DiagramaClock({ c, r }: { c: ClockConfig; r: ClockResult }) {
  const pll = c.sys === 'pll';
  const bad = (id: string) => r.warnings.some((w) => w.id === id);
  const hsiPll = pll && c.pllSource === 'hsi';
  const hsePll = pll && c.pllSource === 'hse';
  const hsiOn = c.sys === 'hsi' || hsiPll;
  const hseOn = c.sys === 'hse' || hsePll;
  const timers = (div: number) => (div === 1 ? '× 1' : '× 2');
  const source =
    c.sys === 'pll'
      ? `do PLL, alimentado pelo ${c.pllSource.toUpperCase()}`
      : `do ${c.sys.toUpperCase()}`;
  return (
    <div
      className="emb__scroll m38__arvore"
      tabIndex={0}
      role="region"
      aria-label="Árvore de clock"
    >
      <svg
        viewBox="0 0 800 318"
        role="img"
        aria-label={`Árvore de clock: SYSCLK de ${mhz(r.sysclk)}, ${source}. HCLK ${mhz(r.hclk)}, APB1 ${mhz(r.pclk1)}, APB2 ${mhz(r.pclk2)}.`}
      >
        {/* Sources straight to the system clock selector. */}
        <Wire d="M108 46 H356 Q368 46 368 58 V112" on={c.sys === 'hsi'} />
        <Wire d="M108 272 H356 Q368 272 368 260 V188" on={c.sys === 'hse'} />
        {/* Sources into the PLL. */}
        <Wire d="M108 58 H118 Q126 58 126 66 V134 Q126 142 134 142 H144" on={hsiPll} />
        <Wire d="M108 260 H118 Q126 260 126 252 V166 Q126 158 134 158 H144" on={hsePll} />
        <Wire d="M200 150 H210" on={pll} bad={bad('vco-in')} />
        <Wire d="M270 150 H280" on={pll} bad={bad('vco-out')} />
        <Wire d="M334 150 H352" on={pll} bad={bad('sys')} />
        {/* The selector and what hangs from it. */}
        <Wire d="M384 150 H400" on bad={bad('sys')} />
        <Wire d="M494 150 H512" on bad={bad('sys')} />
        <Wire d="M606 150 H640" on />
        <Wire d="M618 150 V66 Q618 58 626 58 H640" on bad={bad('apb1')} />
        <Wire d="M618 150 V234 Q618 242 626 242 H640" on bad={bad('apb2')} />

        <Box x={12} y={30} w={96} title="HSI (interno)" value="16 MHz" on={hsiOn} />
        <Box x={12} y={244} w={96} title="HSE (cristal)" value="8 MHz" on={hseOn} />

        <g className={`m38__pll${pll ? ' m38__pll--on' : ''}`}>
          <rect x={138} y={92} width={202} height={92} rx={12} />
          <text x={239} y={113}>
            {pll ? `PLL: ${mhz(r.vcoOut / c.p)}` : 'PLL desligado'}
          </text>
        </g>
        <Box x={144} y={128} w={56} title="M" value={`÷ ${c.m}`} on={pll} bad={bad('vco-in')} />
        <Box x={210} y={128} w={60} title="N" value={`× ${c.n}`} on={pll} bad={bad('vco-out')} />
        <Box x={280} y={128} w={54} title="P" value={`÷ ${c.p}`} on={pll} />

        <path className="m38__mux" d="M352 104 L384 124 V176 L352 196 Z" />
        <Box x={400} y={128} w={94} title="SYSCLK" value={mhz(r.sysclk)} bad={bad('sys')} />
        <Box x={512} y={128} w={94} title={`AHB ÷ ${c.ahb}`} value={mhz(r.hclk)} />

        <Box
          x={640}
          y={36}
          w={148}
          title={`APB1 ÷ ${c.apb1}`}
          value={mhz(r.pclk1)}
          bad={bad('apb1')}
        />
        <text x={714} y={97} className="m38__nota">
          timers {timers(c.apb1)}: {mhz(r.tim1)}
        </text>
        <Box x={640} y={128} w={148} title="Núcleo, memória, DMA" value={mhz(r.hclk)} />
        <Box
          x={640}
          y={220}
          w={148}
          title={`APB2 ÷ ${c.apb2}`}
          value={mhz(r.pclk2)}
          bad={bad('apb2')}
        />
        <text x={714} y={281} className="m38__nota">
          timers {timers(c.apb2)}: {mhz(r.tim2)}
        </text>

        <text x={447} y={190} className="m38__nota">
          até {LIMITS.sysMax / 1e6} MHz
        </text>
        <text x={714} y={28} className="m38__nota">
          até {LIMITS.apb1Max / 1e6} MHz
        </text>
        <text x={714} y={212} className="m38__nota">
          até {LIMITS.apb2Max / 1e6} MHz
        </text>
      </svg>
    </div>
  );
}
