/**
 * The data logger of the embedded systems track on the bench (modules 40 and
 * 42): the study board, and on a half breadboard the I2C temperature and
 * humidity sensor, the SPI flash and, optionally, the OLED display. An 8-channel
 * USB logic analyzer (55 × 28 × 14 mm, the cheap 24 MHz kind) can watch the bus:
 * channels 0 and 1 on SCL and SDA, 2 to 5 on CS, SCK, MOSI and MISO, as in the
 * workshop of lesson 40.9. Each signal keeps one wire color from end to end, the
 * same the analyzer screen of the lessons uses.
 */
import { useMemo } from 'react';
import { Anchor } from '../core/view';
import { emission, GLOW } from '../fx/glow';
import { Material } from '../materials/Material';
import { FONT_MONO, FONT_SANS, fitText, useCanvasTexture } from '../materials/textures';
import { Wire } from '../shapes/Wire';
import type { PartAnnotation, PartMeta, PartProps, Vec3 } from '../types';
import { hole, railHole } from './_board-kit';
import { FlashModule, MODULE_SEAT, OledModule, pinOffset, SensorModule } from './_breakouts';
import { RoundedBox } from './_lesson-scene-kit';
import Breadboard from './breadboard';
import CortexBoard, { cortexPin } from './cortex-board';

export type LoggerFocus = 'nenhum' | 'i2c' | 'spi';

export interface LoggerBenchProps {
  /** Logic analyzer connected to the buses. */
  analyzer?: boolean;
  /** OLED display on the breadboard; its lines of text are separated by `|`. */
  display?: boolean;
  text?: string;
  /** Capture running: the analyzer's LED is lit. */
  capturing?: boolean;
  led?: number;
  /** Only the wires of one bus. */
  focus?: LoggerFocus;
}

const BOARD_AT: Vec3 = [-52, 0, 20];
const BREAD_AT: Vec3 = [44, 0, -6];
const LA_AT: Vec3 = [34, 0, 50];
const LA_TURN = 0.16;
const LA = { L: 55, W: 28, H: 14 };

/** First pin of each module on the breadboard (row, column). */
const SEATS = {
  sensor: ['g', 3] as const,
  flash: ['g', 10] as const,
  oled: ['g', 20] as const,
};

interface Signal {
  name: string;
  bus: 'i2c' | 'spi';
  color: string;
  board: string;
  module: 'sensor' | 'flash';
  pin: number;
}

const SIGNALS: Signal[] = [
  { name: 'SCL', bus: 'i2c', color: '#f2c230', board: 'PB6', module: 'sensor', pin: 2 },
  { name: 'SDA', bus: 'i2c', color: '#35bfd6', board: 'PB7', module: 'sensor', pin: 3 },
  { name: 'CS', bus: 'spi', color: '#ee7a33', board: 'PA4', module: 'flash', pin: 1 },
  { name: 'SCK', bus: 'spi', color: '#46b964', board: 'PA5', module: 'flash', pin: 4 },
  { name: 'MOSI', bus: 'spi', color: '#a873de', board: 'PA7', module: 'flash', pin: 3 },
  { name: 'MISO', bus: 'spi', color: '#ee7196', board: 'PA6', module: 'flash', pin: 2 },
];

const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const boardPin = (name: string): Vec3 => add(cortexPin(name), BOARD_AT);
const modulePin = (m: 'sensor' | 'flash', pin: number, row: string): Vec3 =>
  add(hole(row, SEATS[m][1] + pin), BREAD_AT);

const resolve = (props: PartProps) => {
  const p = { ...meta.defaults, ...props };
  return {
    analyzer: p.analyzer !== false,
    display: p.display === true,
    text: String(p.text ?? ''),
    capturing: p.capturing === true,
    led: Number(p.led) || 0,
    focus: (p.focus === 'i2c' || p.focus === 'spi' ? p.focus : 'nenhum') as LoggerFocus,
  };
};

export const meta: PartMeta = {
  id: 'logger-bench',
  label: 'Bancada do registrador de dados',
  category: 'placas',
  summary:
    'A placa de estudo ligada a um sensor I2C e a uma memória flash SPI na protoboard, com um analisador lógico de oito canais escutando os dois barramentos.',
  defaults: {
    analyzer: true,
    display: false,
    text: '24,6 °C|UR 58 %',
    capturing: true,
    led: 1,
    focus: 'nenhum',
  },
  controls: {
    focus: {
      kind: 'select',
      label: 'Fios',
      options: [
        { value: 'nenhum', label: 'Todos' },
        { value: 'i2c', label: 'Só o I2C' },
        { value: 'spi', label: 'Só o SPI' },
      ],
    },
    analyzer: { kind: 'toggle', label: 'Analisador lógico' },
    display: { kind: 'toggle', label: 'Display OLED' },
  },
  annotations: (props) => {
    const p = resolve(props);
    const pin = (anchor: string, text: string): PartAnnotation => ({ at: [0, 0, 0], anchor, text });
    return [
      pin('lb-sensor', 'Sensor de temperatura e umidade: I2C, com SCL e SDA'),
      pin('lb-flash', 'Memória flash: SPI, com CS, SCK, MOSI e MISO'),
      ...(p.display ? [pin('lb-oled', 'Display OLED de 128 × 64 pontos')] : []),
      ...(p.analyzer
        ? [
            pin('lb-la', 'Analisador lógico de 8 canais, ligado ao computador por USB'),
            pin('lb-clip', 'Um fio do analisador por sinal, mais o GND em comum'),
          ]
        : []),
      pin('lb-board', 'Placa de estudo: o controlador dos dois barramentos'),
    ];
  },
  describe: (props) => {
    const p = resolve(props);
    return [
      'Bancada com a placa de estudo à esquerda e uma protoboard à direita, com um módulo de sensor de temperatura e umidade e um módulo de memória flash. O sensor usa dois fios de sinal, SCL e SDA; a memória usa quatro, CS, SCK, MOSI e MISO.',
      p.display ? `O display OLED mostra ${p.text.split('|').join(', ')}.` : '',
      p.analyzer ? 'Na frente, um analisador lógico com um fio colorido em cada sinal.' : '',
    ]
      .filter(Boolean)
      .join(' ');
  },
  view: [0.1, 1.05, 0.95],
  stage: { surface: 'tapete', margin: 1.02 },
};

export default function LoggerBench(props: LoggerBenchProps) {
  const p = resolve(props as PartProps);
  const shown = SIGNALS.filter((s) => p.focus === 'nenhum' || s.bus === p.focus);
  const seat = (m: keyof typeof SEATS): Vec3 => {
    const [row, col] = SEATS[m];
    const h = add(hole(row, col), BREAD_AT);
    const o = pinOffset(m, 0);
    return [h[0] - o[0], h[1] - MODULE_SEAT, h[2] - o[2]];
  };
  return (
    <group>
      <group position={BOARD_AT}>
        <CortexBoard led={p.led} serial={p.capturing} />
        <Anchor name="lb-board" position={[12, 7, 0]} />
      </group>
      <group position={BREAD_AT}>
        <Breadboard variant="meia" />
      </group>
      <group position={seat('sensor')}>
        <SensorModule />
        <Anchor name="lb-sensor" position={[0, 9, -2.5]} />
      </group>
      <group position={seat('flash')}>
        <FlashModule />
        <Anchor name="lb-flash" position={[0, 9.5, -3]} />
      </group>
      {p.display && (
        <group position={seat('oled')}>
          <OledModule text={p.text} />
          <Anchor name="lb-oled" position={[4, 9.5, -3]} />
        </group>
      )}
      <Supply display={p.display} />
      {shown.map((s, i) => (
        <SignalWire key={s.name} signal={s} order={SIGNALS.indexOf(s)} index={i} />
      ))}
      {p.analyzer && <Analyzer capturing={p.capturing} signals={shown} />}
    </group>
  );
}

const PLUG_L = 12;

/** Dupont housing over a pin or hole, standing. */
function Plug({ at: [x, y, z], color = '#1b1b1d' }: { at: Vec3; color?: string }) {
  return (
    <mesh position={[x, y + PLUG_L / 2, z]}>
      <boxGeometry args={[2.35, PLUG_L, 2.35]} />
      <Material preset="absBlack" color={color} />
    </mesh>
  );
}

function Lead({ from, to, color, lift }: { from: Vec3; to: Vec3; color: string; lift: number }) {
  const points = useMemo<Vec3[]>(() => {
    const a: Vec3 = [from[0], from[1] + PLUG_L, from[2]];
    const b: Vec3 = [to[0], to[1] + PLUG_L, to[2]];
    const top = Math.max(a[1], b[1]) + lift;
    return [
      a,
      [a[0], a[1] + 4, a[2]],
      [a[0] + (b[0] - a[0]) * 0.28, top, a[2] + (b[2] - a[2]) * 0.2],
      [a[0] + (b[0] - a[0]) * 0.72, top, a[2] + (b[2] - a[2]) * 0.8],
      [b[0], b[1] + 4, b[2]],
      b,
    ];
  }, [from, to, lift]);
  return (
    <group>
      <Plug at={from} />
      <Plug at={to} />
      <Wire points={points} radius={0.65} smooth material={{ preset: 'pvc', color }} />
    </group>
  );
}

function SignalWire({ signal, order, index }: { signal: Signal; order: number; index: number }) {
  const from = useMemo(() => boardPin(signal.board), [signal]);
  const to = useMemo(() => modulePin(signal.module, signal.pin, 'i'), [signal]);
  return <Lead from={from} to={to} color={signal.color} lift={9 + order * 2.2 + index * 0.2} />;
}

/** 3,3 V and GND from the board to the rails, and short jumpers to the modules. */
function Supply({ display }: { display: boolean }) {
  const links = useMemo(() => {
    const rail = (r: 'top+' | 'top-', x: number) => add(railHole(r, x), BREAD_AT);
    const list: { a: Vec3; b: Vec3; color: string }[] = [];
    const add2 = (m: 'sensor' | 'flash', pin: number, r: 'top+' | 'top-', color: string) => {
      const a = modulePin(m, pin, 'j');
      list.push({ a, b: rail(r, a[0] - BREAD_AT[0]), color });
    };
    add2('sensor', 0, 'top+', '#c8302a');
    add2('sensor', 1, 'top-', '#232326');
    add2('flash', 0, 'top+', '#c8302a');
    add2('flash', 5, 'top-', '#232326');
    return {
      list,
      vcc: { from: boardPin('3V3'), to: rail('top+', -40) },
      gnd: { from: boardPin('GND'), to: rail('top-', -36) },
    };
  }, []);
  const oled = useMemo(() => {
    const at = (pin: number): Vec3 => add(hole('j', SEATS.oled[1] + pin), BREAD_AT);
    const r = (name: 'top+' | 'top-', x: number) => add(railHole(name, x - BREAD_AT[0]), BREAD_AT);
    return [
      { a: at(0), b: r('top-', at(0)[0]), color: '#232326' },
      { a: at(1), b: r('top+', at(1)[0]), color: '#c8302a' },
    ];
  }, []);
  return (
    <group>
      <Lead {...links.vcc} color="#c8302a" lift={22} />
      <Lead {...links.gnd} color="#232326" lift={25} />
      {[...links.list, ...(display ? oled : [])].map(({ a, b, color }, i) => (
        <Wire
          key={i}
          points={[
            [a[0], a[1] - 2, a[2]],
            [a[0], a[1] + 2.4, a[2]],
            [b[0], b[1] + 2.4, b[2]],
            [b[0], b[1] - 2, b[2]],
          ]}
          radius={0.55}
          bend={1}
          material={{ preset: 'pvc', color }}
        />
      ))}
    </group>
  );
}

/** The USB logic analyzer, its flying leads and the cable to the computer. */
function Analyzer({ capturing, signals }: { capturing: boolean; signals: Signal[] }) {
  const face = useCanvasTexture(
    (ctx, w, h) => {
      ctx.fillStyle = '#1d2024';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#f0f2f4';
      fitText(ctx, 'ANALISADOR LÓGICO', w / 2, h * 0.3, w * 0.8, h * 0.17, {
        weight: 700,
        family: FONT_SANS,
      });
      ctx.fillStyle = '#9fb0bf';
      fitText(ctx, '8 canais · 24 MHz · 3,3 V / 5 V', w / 2, h * 0.52, w * 0.8, h * 0.11, {
        weight: 500,
        family: FONT_MONO,
      });
      // The legend of the leads, in the color of each wire.
      SIGNALS.forEach((s, i) => {
        const x = w * (0.16 + (i * 0.68) / (SIGNALS.length - 1));
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(x, h * 0.74, h * 0.045, 0, Math.PI * 2);
        ctx.fill();
        fitText(ctx, `CH${i}`, x, h * 0.88, w * 0.1, h * 0.09, { weight: 600, family: FONT_MONO });
      });
    },
    'la-face',
    { width: 1100, height: 560, fonts: [`700 40px ${FONT_SANS}`, `600 40px ${FONT_MONO}`] },
  );
  const light = emission('#58ff8a', capturing ? 1 : 0, GLOW);
  const cos = Math.cos(LA_TURN);
  const sin = Math.sin(LA_TURN);
  const local = (x: number, y: number, z: number): Vec3 => [
    LA_AT[0] + x * cos + z * sin,
    y,
    LA_AT[2] - x * sin + z * cos,
  ];
  return (
    <group>
      <group position={LA_AT} rotation={[0, LA_TURN, 0]}>
        <RoundedBox size={[LA.L, LA.H, LA.W]} radius={2.4} position={[0, LA.H / 2, 0]}>
          <Material preset="absDark" color="#1d2024" roughness={0.5} />
        </RoundedBox>
        <mesh position={[0, LA.H + 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[LA.L - 6, LA.W - 4]} />
          <Material color="#ffffff" map={face} roughness={0.45} />
        </mesh>
        <mesh position={[LA.L / 2 - 4.5, LA.H + 0.15, -LA.W / 2 + 4.5]}>
          <cylinderGeometry args={[0.9, 0.9, 0.5, 20]} />
          <Material color={capturing ? '#b8ffd0' : '#2f4a38'} roughness={0.3} {...light} />
        </mesh>
        <mesh position={[0, 7, -LA.W / 2]}>
          <boxGeometry args={[26, 5.4, 3]} />
          <Material preset="absBlack" />
        </mesh>
        <Anchor name="lb-la" position={[14, LA.H + 1, 6]} />
      </group>
      {signals.map((s) => (
        <ProbeLead
          key={s.name}
          color={s.color}
          from={local(-8.9 + SIGNALS.indexOf(s) * 2.54, 7, -LA.W / 2 - 1)}
          to={modulePin(s.module, s.pin, 'f')}
          side={SIGNALS.indexOf(s)}
        />
      ))}
      <Anchor name="lb-clip" position={add(modulePin('flash', 2, 'f'), [0, 16, 6])} />
      <ProbeLead
        color="#55585e"
        from={local(8.9, 7, -LA.W / 2 - 1)}
        to={add(railHole('bottom-', 12), BREAD_AT)}
        side={6}
      />
      <Wire
        points={[
          local(LA.L / 2 - 2, 6, 0),
          local(LA.L / 2 + 14, 5, 1),
          local(LA.L / 2 + 30, 2.2, 10),
          local(LA.L / 2 + 44, 2.2, 26),
        ]}
        radius={1.9}
        smooth
        material={{ preset: 'pvc', color: '#26282c' }}
      />
      <mesh position={local(LA.L / 2 + 5, 6, 0)} rotation={[0, LA_TURN, 0]}>
        <boxGeometry args={[12, 6, 9]} />
        <Material preset="absBlack" roughness={0.55} />
      </mesh>
    </group>
  );
}

function ProbeLead({
  color,
  from,
  to,
  side,
}: {
  color: string;
  from: Vec3;
  to: Vec3;
  side: number;
}) {
  const end: Vec3 = [to[0], to[1] + PLUG_L, to[2]];
  return (
    <group>
      <Plug at={to} color="#1b1b1d" />
      <Wire
        points={[
          from,
          [from[0], from[1] + 1, from[2] - 5],
          [
            from[0] + (end[0] - from[0]) * 0.45,
            end[1] + 2 + side * 1.2,
            from[2] + (end[2] - from[2]) * 0.55,
          ],
          [end[0], end[1] + 5, end[2] + 2.5],
          end,
        ]}
        radius={0.6}
        smooth
        material={{ preset: 'pvc', color }}
      />
    </group>
  );
}
