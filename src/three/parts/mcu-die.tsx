/**
 * A Cortex-M microcontroller opened up (lessons 38.1, 38.8, 46.1, 46.6): an
 * LQFP-64 body (10 × 10 × 1,4 mm, JEDEC MS-026) with the epoxy over the die
 * etched away, the way chips are decapped for photographs. Under it, the
 * silicon die on its silver-plated paddle and the 64 gold bond wires. The
 * floor plan follows the proportions seen in published die photographs of
 * mid-range Cortex-M4 parts (flash and SRAM arrays take most of the area, the
 * core is small); the position of each block is illustrative. The die is
 * drawn at 6 mm a side, larger than the real 4 mm, and the wires thicker than
 * the real 25 µm, so they read.
 *
 * `focus` keeps one block bright; `flow` runs data over the bus between the
 * blocks that take part in an operation.
 */
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import {
  CatmullRomCurve3,
  ExtrudeGeometry,
  Path,
  Shape,
  Vector3,
  type Group,
  type MeshBasicMaterial,
} from 'three';
import { Anchor } from '../core/view';
import { emission } from '../fx/glow';
import { Material } from '../materials/Material';
import { useCanvasTexture } from '../materials/textures';
import { useDisposable } from '../shapes/Wire';
import type { PartMeta, PartProps, Vec3 } from '../types';
import {
  bentStrip,
  bondWires,
  extrudeOutline,
  mergeAll,
  mergeAt,
  placed,
  stripOutline,
  type Pt,
} from './_semi-geometry';
import { icPads, random } from './_semi-parts';

export type DieBlock =
  | 'nucleo'
  | 'fpu'
  | 'nvic'
  | 'flash'
  | 'sram'
  | 'barramento'
  | 'dma'
  | 'clock'
  | 'timers'
  | 'serial'
  | 'adc'
  | 'gpio';
export type DieFlow = 'nenhum' | 'busca' | 'dados' | 'periferico' | 'adc-cpu' | 'adc-dma';

export interface McuDieProps {
  focus?: DieBlock | 'nenhum';
  flow?: DieFlow;
  /** Epoxy window open over the die. */
  open?: boolean;
}

const PKG = 10;
const PKG_H = 1.4;
const STANDOFF = 0.1;
const DIE = 6;
const DIE_T = 0.28;
const PINS = 64;
const PITCH = 0.5;
const LEAD_T = 0.14;
const WINDOW = 8.1;
const LEAD_Y = STANDOFF + PKG_H / 2;
const DIE_Y = LEAD_Y - 0.28;
const DIE_TOP = DIE_Y + DIE_T;

/** Floor plan: [x, y, width, height] as fractions of the die, from its back-left corner. */
const PLAN: Record<DieBlock, [number, number, number, number]> = {
  flash: [0.09, 0.09, 0.37, 0.42],
  sram: [0.54, 0.09, 0.37, 0.25],
  nucleo: [0.54, 0.4, 0.2, 0.17],
  fpu: [0.54, 0.58, 0.2, 0.08],
  nvic: [0.54, 0.67, 0.2, 0.05],
  dma: [0.78, 0.4, 0.13, 0.13],
  clock: [0.78, 0.56, 0.13, 0.16],
  barramento: [0.475, 0.09, 0.05, 0.82],
  timers: [0.09, 0.56, 0.18, 0.16],
  serial: [0.29, 0.56, 0.17, 0.16],
  adc: [0.09, 0.77, 0.22, 0.14],
  gpio: [0.54, 0.77, 0.37, 0.14],
};

const BLOCK_NOTES: Record<DieBlock, string> = {
  nucleo: 'Núcleo Cortex-M4: busca, decodifica e executa as instruções',
  fpu: 'FPU: contas com ponto flutuante',
  nvic: 'NVIC: decide qual interrupção atende primeiro',
  flash: 'Flash: o programa e as constantes',
  sram: 'SRAM: variáveis, heap e pilha',
  barramento: 'Barramento: o caminho entre o núcleo, as memórias e os periféricos',
  dma: 'DMA: copia dados sem ocupar o núcleo',
  clock: 'PLL e osciladores: geram o clock',
  timers: 'Timers: tempo, PWM e captura',
  serial: 'UART, I2C e SPI: conversam com outros chips',
  adc: 'ADC: transforma tensão em número',
  gpio: 'GPIO: os registradores que comandam os pinos',
};

const FLOWS: Record<Exclude<DieFlow, 'nenhum'>, { path: [DieBlock, DieBlock]; color: string }[]> = {
  busca: [{ path: ['flash', 'nucleo'], color: '#ffd24a' }],
  dados: [
    { path: ['sram', 'nucleo'], color: '#4fd8eb' },
    { path: ['nucleo', 'sram'], color: '#ff9a5c' },
  ],
  periferico: [{ path: ['nucleo', 'gpio'], color: '#7be495' }],
  'adc-cpu': [
    { path: ['adc', 'nucleo'], color: '#ff9a5c' },
    { path: ['nucleo', 'sram'], color: '#ff9a5c' },
  ],
  'adc-dma': [
    { path: ['adc', 'dma'], color: '#7be495' },
    { path: ['dma', 'sram'], color: '#7be495' },
  ],
};

const FLOW_LABELS: Record<DieFlow, string> = {
  nenhum: 'Parado',
  busca: 'Buscar instrução: flash para o núcleo',
  dados: 'Ler e gravar variável: SRAM e núcleo',
  periferico: 'Escrever num pino: núcleo para o GPIO',
  'adc-cpu': 'ADC lido pelo processador',
  'adc-dma': 'ADC para a SRAM pelo DMA',
};

const BLOCK_LABELS: Record<DieBlock | 'nenhum', string> = {
  nenhum: 'Nenhum',
  nucleo: 'Núcleo',
  fpu: 'FPU',
  nvic: 'NVIC',
  flash: 'Flash',
  sram: 'SRAM',
  barramento: 'Barramento',
  dma: 'DMA',
  clock: 'Clock (PLL)',
  timers: 'Timers',
  serial: 'UART, I2C e SPI',
  adc: 'ADC',
  gpio: 'GPIO',
};

const center = (b: DieBlock): Vec3 => {
  const [x, y, w, h] = PLAN[b];
  return [(x + w / 2 - 0.5) * DIE, DIE_TOP, (y + h / 2 - 0.5) * DIE];
};

const resolve = (props: PartProps) => {
  const p = { ...meta.defaults, ...props };
  return {
    focus: (String(p.focus) in PLAN ? p.focus : 'nenhum') as DieBlock | 'nenhum',
    flow: (String(p.flow) in FLOWS ? p.flow : 'nenhum') as DieFlow,
    open: p.open !== false,
  };
};

export const meta: PartMeta = {
  id: 'mcu-die',
  label: 'Microcontrolador aberto',
  category: 'semicondutores',
  summary:
    'Um microcontrolador Cortex-M com o epóxi aberto: o chip de silício com a flash, a SRAM, o núcleo e os periféricos, e os fios de ouro que o ligam aos 64 terminais.',
  defaults: { focus: 'nenhum', flow: 'nenhum', open: true },
  controls: {
    focus: {
      kind: 'select',
      label: 'Destacar o bloco',
      options: (Object.keys(BLOCK_LABELS) as (DieBlock | 'nenhum')[]).map((value) => ({
        value,
        label: BLOCK_LABELS[value],
      })),
    },
    flow: {
      kind: 'select',
      label: 'Dados no barramento',
      options: (Object.keys(FLOW_LABELS) as DieFlow[]).map((value) => ({
        value,
        label: FLOW_LABELS[value],
      })),
    },
    open: { kind: 'toggle', label: 'Epóxi aberto' },
  },
  annotations: (props) => {
    const p = resolve(props);
    if (!p.open)
      return [{ at: [0, STANDOFF + PKG_H, 0], text: 'Epóxi preto: protege o chip de silício' }];
    const shown: DieBlock[] =
      p.focus !== 'nenhum'
        ? [p.focus]
        : [
            'nucleo',
            'flash',
            'sram',
            'barramento',
            'dma',
            'clock',
            'timers',
            'serial',
            'adc',
            'gpio',
          ];
    return [
      ...shown.map((b) => ({ at: [0, 0, 0] as Vec3, anchor: `die-${b}`, text: BLOCK_NOTES[b] })),
      ...(p.focus === 'nenhum'
        ? [
            {
              at: [0, 0, 0] as Vec3,
              anchor: 'die-wire',
              text: 'Fio de ouro: liga cada terminal a uma ilha do chip',
            },
          ]
        : []),
    ];
  },
  describe: (props) => {
    const p = resolve(props);
    if (!p.open) return 'Microcontrolador fechado: corpo preto de 10 × 10 mm com 64 terminais.';
    return [
      'Microcontrolador de 10 × 10 mm com uma janela aberta no epóxi. Dentro, o chip de silício, com a flash e a SRAM ocupando a maior parte da área, o núcleo pequeno no meio e os periféricos em volta, ligado por fios de ouro aos 64 terminais.',
      p.focus !== 'nenhum' ? `Em destaque: ${BLOCK_LABELS[p.focus]}.` : '',
      p.flow !== 'nenhum' ? `Dados circulando: ${FLOW_LABELS[p.flow]}.` : '',
    ]
      .filter(Boolean)
      .join(' ');
  },
  view: [0.16, 1.2, 0.72],
  stage: { surface: 'tapete', margin: 0.86 },
  animated: (props) => resolve(props).flow !== 'nenhum',
};

const PAD_LIST = icPads(DIE, DIE, PINS);

/** Lead tips around the paddle, in the order of the die pads (left, front, right, back). */
function fingers(): { tip: Pt; angle: number; along: number }[] {
  const out: { tip: Pt; angle: number; along: number }[] = [];
  const near = DIE / 2 + 0.52;
  for (const angle of [Math.PI, -Math.PI / 2, 0, Math.PI / 2])
    for (let j = 0; j < 16; j++) {
      const along = (j - 7.5) * PITCH;
      const k = (along / (PKG / 2)) * (near + 0.35);
      out.push({ angle, along, tip: side(angle, near, k) });
    }
  return out;
}
const side = (angle: number, out: number, along: number): Pt => [
  Math.cos(angle) * out - Math.sin(angle) * along,
  -Math.sin(angle) * out - Math.cos(angle) * along,
];
const FINGERS = fingers();

export default function McuDie(props: McuDieProps) {
  const p = resolve(props as PartProps);

  const body = useDisposable(() => {
    const ring = (half: number, hole: number, r: number) => {
      const s = new Shape();
      roundRect(s, half, r);
      if (hole > 0) {
        const h = new Path();
        roundRect(h, hole, 0.5);
        s.holes.push(h);
      }
      return s;
    };
    const bevel = 0.09;
    const slab = (y0: number, y1: number, hole: number) => {
      const g = new ExtrudeGeometry(ring(PKG / 2 - bevel, hole, 0.3), {
        depth: y1 - y0 - bevel * 2,
        bevelEnabled: true,
        bevelSize: bevel,
        bevelThickness: bevel,
        bevelSegments: 4,
        curveSegments: 10,
      });
      g.rotateX(-Math.PI / 2);
      g.translate(0, y0 + bevel, 0);
      return g;
    };
    return mergeAll([
      slab(STANDOFF, LEAD_Y - 0.06, 0),
      slab(LEAD_Y - 0.1, STANDOFF + PKG_H, p.open ? WINDOW / 2 : 0),
    ]);
  }, [p.open]);

  const leads = useDisposable(() => {
    const one = bentStrip(
      [
        [-0.25, LEAD_Y],
        [0.22, LEAD_Y],
        [0.48, LEAD_T / 2],
        [1, LEAD_T / 2],
      ],
      LEAD_T,
      0.22,
      0.2,
    );
    const all = mergeAt(
      one,
      FINGERS.map((f) => {
        const [x, z] = side(f.angle, PKG / 2, f.along);
        return placed([x, 0, z], [0, f.angle, 0]);
      }),
    );
    one.dispose();
    return all;
  }, []);

  const frame = useDisposable(() => {
    const parts = FINGERS.map((f) => {
      const g = extrudeOutline(
        stripOutline([side(f.angle, PKG / 2 - 0.2, f.along), f.tip], [0.24, 0.19]),
        LEAD_T,
      );
      g.rotateX(Math.PI / 2);
      return g;
    });
    return mergeAll(parts).translate(0, LEAD_Y + 0.02, 0);
  }, []);

  const wires = useDisposable(
    () =>
      bondWires(
        PAD_LIST.map(([x, z], i) => ({
          from: [x * 1.06, DIE_TOP, z * 1.06] as Vec3,
          to: [FINGERS[i]!.tip[0], LEAD_Y + 0.02, FINGERS[i]!.tip[1]] as Vec3,
          loop: 0.3,
        })),
        0.022,
        [0, 1, 0],
        { radial: 6, segments: 18 },
      ),
    [],
  );

  const surface = useCanvasTexture(drawFloorPlan, 'mcu-die', { width: 1536, height: 1536 });

  return (
    <group>
      <mesh geometry={body}>
        <Material preset="epoxyBlack" color="#1b1b1e" roughness={0.58} />
      </mesh>
      <mesh geometry={leads}>
        <Material preset="tin" roughness={0.36} />
      </mesh>
      {p.open && (
        <>
          <mesh geometry={frame}>
            <Material preset="tin" color="#d9d6cf" roughness={0.34} />
          </mesh>
          <mesh position={[0, DIE_Y - 0.06, 0]}>
            <boxGeometry args={[DIE + 0.5, 0.1, DIE + 0.5]} />
            <Material preset="tin" color="#cfcbc2" roughness={0.42} />
          </mesh>
          <mesh position={[0, DIE_Y + DIE_T / 2, 0]}>
            <boxGeometry args={[DIE, DIE_T, DIE]} />
            <Material color="#565a63" metalness={0.6} roughness={0.28} />
          </mesh>
          <mesh position={[0, DIE_TOP + 0.003, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[DIE, DIE]} />
            {/* The oxide and nitride films over the metal give real dies their shifting colours. */}
            <Material
              color="#ffffff"
              map={surface}
              metalness={0.72}
              roughness={0.3}
              iridescence={0.7}
              iridescenceIOR={1.7}
              iridescenceThicknessRange={[180, 420]}
              clearcoat={0.5}
              clearcoatRoughness={0.12}
              envMapIntensity={1.5}
            />
          </mesh>
          <FocusMask focus={p.focus} />
          <mesh geometry={wires}>
            <Material preset="gold" />
          </mesh>
          {p.flow !== 'nenhum' &&
            FLOWS[p.flow].map((f) => <Packets key={`${p.flow}${f.path.join()}`} {...f} />)}
          {(Object.keys(PLAN) as DieBlock[]).map((b) => (
            <Anchor key={b} name={`die-${b}`} position={center(b)} />
          ))}
          <Anchor name="die-wire" position={[DIE / 2 + 0.25, DIE_TOP + 0.25, -0.75]} />
        </>
      )}
    </group>
  );
}

function roundRect(s: Path, half: number, r: number) {
  s.moveTo(-half + r, -half);
  s.lineTo(half - r, -half);
  s.quadraticCurveTo(half, -half, half, -half + r);
  s.lineTo(half, half - r);
  s.quadraticCurveTo(half, half, half - r, half);
  s.lineTo(-half + r, half);
  s.quadraticCurveTo(-half, half, -half, half - r);
  s.lineTo(-half, -half + r);
  s.quadraticCurveTo(-half, -half, -half + r, -half);
}

/** Darkens the die around the block in focus and draws its outline; fades in. */
function FocusMask({ focus }: { focus: DieBlock | 'nenhum' }) {
  const material = useRef<MeshBasicMaterial>(null);
  const map = useCanvasTexture(
    (ctx, w, h) => {
      if (focus === 'nenhum') return;
      const [x, y, bw, bh] = PLAN[focus];
      ctx.fillStyle = 'rgba(6,9,14,0.72)';
      ctx.fillRect(0, 0, w, h);
      ctx.clearRect(x * w, y * h, bw * w, bh * h);
      ctx.strokeStyle = '#ffd24a';
      ctx.lineWidth = w * 0.007;
      ctx.strokeRect(x * w, y * h, bw * w, bh * h);
    },
    `foco-${focus}`,
    { width: 768, height: 768 },
  );
  useFrame(({ invalidate }, dt) => {
    const m = material.current;
    if (!m) return;
    const target = focus === 'nenhum' ? 0 : 1;
    if (Math.abs(m.opacity - target) < 0.01) return;
    m.opacity += (target - m.opacity) * (1 - Math.exp(-8 * Math.min(dt, 0.1)));
    invalidate();
  });
  return (
    <mesh
      position={[0, DIE_TOP + 0.009, 0]}
      rotation={[-Math.PI / 2, 0, 0]}
      userData={{ noShadow: true }}
    >
      <planeGeometry args={[DIE, DIE]} />
      <meshBasicMaterial ref={material} map={map} transparent opacity={0} depthWrite={false} />
    </mesh>
  );
}

const PACKETS = 6;

/** Data words travelling block → bus → block. */
function Packets({ path, color }: { path: [DieBlock, DieBlock]; color: string }) {
  const group = useRef<Group>(null);
  const curve = useMemo(() => {
    const y = DIE_TOP + 0.06;
    const a = center(path[0]);
    const b = center(path[1]);
    const bus = center('barramento')[0];
    const points = [
      [a[0], a[2]],
      [(a[0] + bus) / 2, a[2]],
      [bus, a[2] + (b[2] - a[2]) * 0.12],
      [bus, b[2] - (b[2] - a[2]) * 0.12],
      [(b[0] + bus) / 2, b[2]],
      [b[0], b[2]],
    ].map(([x, z]) => new Vector3(x, y, z));
    return new CatmullRomCurve3(points, false, 'centripetal');
  }, [path]);
  const glow = emission(color, 1, 1.5);
  useFrame(({ clock }) => {
    group.current?.children.forEach((dot, i) => {
      const t = (clock.elapsedTime * 0.35 + i / PACKETS) % 1;
      curve.getPointAt(t, dot.position);
      dot.scale.setScalar(Math.min(1, Math.min(t, 1 - t) * 10));
    });
  });
  return (
    <group ref={group}>
      {Array.from({ length: PACKETS }, (_, i) => (
        <mesh key={i} userData={{ noShadow: true }}>
          <sphereGeometry args={[0.09, 16, 12]} />
          <meshStandardMaterial
            color={color}
            emissive={glow.emissive}
            emissiveIntensity={glow.emissiveIntensity}
          />
        </mesh>
      ))}
    </group>
  );
}

// ---------------------------------------------------------------------------
// Floor plan, painted like a die photograph

function drawFloorPlan(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const rnd = random(4);
  const px = (f: number) => f * w;
  ctx.fillStyle = '#6a6480';
  ctx.fillRect(0, 0, w, h);

  // Filler metal between the blocks: a fine, regular dot pattern.
  ctx.fillStyle = 'rgba(226,214,200,0.34)';
  for (let y = 0; y < h; y += 7)
    for (let x = (y / 7) % 2 ? 3 : 0; x < w; x += 7) ctx.fillRect(x, y, 3, 3);

  const area = (b: DieBlock) => {
    const [x, y, bw, bh] = PLAN[b];
    return [px(x), px(y), px(bw), px(bh)] as const;
  };

  /** Memory array: mats of fine lines with decoder strips between them. */
  const memory = (
    b: DieBlock,
    cols: number,
    rows: number,
    base: string,
    line: string,
    strip: string,
  ) => {
    const [x, y, bw, bh] = area(b);
    ctx.fillStyle = strip;
    ctx.fillRect(x, y, bw, bh);
    const gap = w * 0.005;
    const mw = (bw - gap * (cols + 1)) / cols;
    const mh = (bh - gap * (rows + 1)) / rows;
    for (let c = 0; c < cols; c++)
      for (let r = 0; r < rows; r++) {
        const mx = x + gap + c * (mw + gap);
        const my = y + gap + r * (mh + gap);
        ctx.fillStyle = base;
        ctx.fillRect(mx, my, mw, mh);
        ctx.fillStyle = line;
        for (let i = 0; i < mw; i += 4) ctx.fillRect(mx + i, my, 1.4, mh);
        for (let j = 0; j < mh; j += 9) ctx.fillRect(mx, my + j, mw, 0.9);
      }
  };

  /** Synthesised logic: rows of standard cells, no visible order. */
  const logic = (b: DieBlock, base: string, tints: string[], seedRow = 5) => {
    const [x, y, bw, bh] = area(b);
    ctx.fillStyle = base;
    ctx.fillRect(x, y, bw, bh);
    for (let j = 0; j < bh; j += seedRow) {
      let i = 0;
      while (i < bw) {
        const cw = 2 + rnd() * 9;
        ctx.globalAlpha = 0.25 + rnd() * 0.6;
        ctx.fillStyle = tints[Math.floor(rnd() * tints.length)]!;
        ctx.fillRect(x + i, y + j, Math.min(cw, bw - i), seedRow - 1.3);
        i += cw + 0.8;
      }
    }
    ctx.globalAlpha = 1;
    // Routing on the upper metal layers.
    ctx.strokeStyle = 'rgba(236,222,196,0.28)';
    ctx.lineWidth = 1;
    for (let k = 0; k < (bw * bh) / 900; k++) {
      const sx = x + rnd() * bw;
      const sy = y + rnd() * bh;
      const ex = Math.min(x + bw, sx + rnd() * bw * 0.25);
      const ey = Math.min(y + bh, sy + rnd() * bh * 0.25);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(ex, sy);
      ctx.lineTo(ex, ey);
      ctx.stroke();
    }
  };

  /** Analog: big capacitor plates and transistor fingers. */
  const analog = (b: DieBlock, base: string, plate: string) => {
    const [x, y, bw, bh] = area(b);
    ctx.fillStyle = base;
    ctx.fillRect(x, y, bw, bh);
    const n = 4;
    const gap = bw * 0.03;
    const cw = (bw - gap * (n + 1)) / n;
    for (let c = 0; c < n; c++) {
      let top = y + gap;
      while (top < y + bh - gap * 2) {
        const ph = Math.min(bh * (0.16 + rnd() * 0.3), y + bh - gap - top);
        const left = x + gap + c * (cw + gap);
        ctx.fillStyle = plate;
        ctx.fillRect(left, top, cw, ph);
        ctx.fillStyle = 'rgba(20,24,36,0.5)';
        if (rnd() > 0.45)
          for (let i = 3; i < cw - 2; i += 6) ctx.fillRect(left + i, top + 3, 2, ph - 6);
        else ctx.strokeRect(left + 3, top + 3, cw - 6, ph - 6);
        top += ph + gap;
      }
    }
  };

  memory('flash', 2, 8, '#7d5a86', 'rgba(232,196,226,0.3)', '#4b3c62');
  memory('sram', 6, 3, '#3f7d78', 'rgba(190,240,224,0.32)', '#2c4f5a');
  logic('nucleo', '#5a4a34', ['#c9a25c', '#e0c184', '#8f7440', '#6d8a72']);
  logic('fpu', '#4f4636', ['#b58d52', '#d8b577', '#7e6a45']);
  logic('nvic', '#4a4a3a', ['#a3a065', '#cfc98a', '#71764c']);
  logic('dma', '#32465c', ['#6f9ac0', '#9dbfd8', '#4b6a8c']);
  logic('timers', '#344a44', ['#6fae8d', '#9ccdb2', '#4d7d66']);
  logic('serial', '#3b405f', ['#7f88c4', '#a9b0dc', '#565f96']);
  logic('gpio', '#3d4a52', ['#86a3ac', '#b2c8cc', '#5b7680']);
  analog('clock', '#4b3a3a', '#a8826c');
  analog('adc', '#3c4433', '#94a06e');

  // The bus: wide parallel lines in the top metal.
  {
    const [x, y, bw, bh] = area('barramento');
    ctx.fillStyle = '#3a3a46';
    ctx.fillRect(x, y, bw, bh);
    for (let i = 2; i < bw - 2; i += 6) {
      ctx.fillStyle = (i / 6) % 4 < 1 ? '#e3d3ad' : '#b7a98c';
      ctx.fillRect(x + i, y, 3.4, bh);
    }
    // Taps into each block.
    for (const b of Object.keys(PLAN) as DieBlock[]) {
      if (b === 'barramento') continue;
      const [ax, ay, aw, ah] = area(b);
      const left = ax + aw < x;
      const from = left ? ax + aw : x + bw;
      const to = left ? x : ax;
      for (let k = 0; k < 8; k++) {
        ctx.fillStyle = '#c8b994';
        ctx.fillRect(from, ay + ah / 2 - 16 + k * 4.4, to - from, 2.4);
      }
    }
  }

  // Power straps over everything, then the pad ring.
  ctx.fillStyle = 'rgba(226,214,188,0.16)';
  for (let k = 1; k < 16; k++) {
    ctx.fillRect(px(0.06 + k * 0.055), px(0.07), 4, px(0.86));
    ctx.fillRect(px(0.07), px(0.06 + k * 0.055), px(0.86), 3);
  }
  ctx.strokeStyle = '#c9bda3';
  ctx.lineWidth = w * 0.004;
  ctx.strokeRect(px(0.072), px(0.072), px(0.856), px(0.856));
  ctx.strokeStyle = '#8d8fa0';
  ctx.lineWidth = w * 0.005;
  ctx.strokeRect(px(0.006), px(0.006), px(0.988), px(0.988));
  const size = w * 0.016;
  for (const [x, z] of PAD_LIST) {
    const cx = (x * 1.06) / DIE + 0.5;
    const cy = (z * 1.06) / DIE + 0.5;
    ctx.fillStyle = 'rgba(22,25,38,0.65)';
    ctx.fillRect(px(cx) - size * 0.85, px(cy) - size * 0.85, size * 1.7, size * 1.7);
    ctx.fillStyle = '#e9e4d8';
    ctx.fillRect(px(cx) - size / 2, px(cy) - size / 2, size, size);
  }
}
