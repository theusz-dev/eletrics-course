/**
 * Small I2C and SPI modules of the embedded systems benches: a temperature
 * and humidity sensor, an SPI NOR flash and a 0,96" OLED display, each on its
 * own board with a row of 2,54 mm pins. Generic, no brands. Private helper of
 * `logger-bench`, `iot-node`, `can-bench` and `coffee-machine`.
 */
import { useMemo, type ReactNode } from 'react';
import { Material } from '../materials/Material';
import { FONT_MONO, FONT_SANS, fitText, useCanvasTexture } from '../materials/textures';
import type { PcbLayout, PcbPad, PcbTrace, Point } from '../pcb/layout';
import { PrintedCircuitBoard } from '../pcb/PrintedCircuitBoard';
import type { Vec3 } from '../types';
import {
  at,
  BOARD_Y,
  HeaderPins,
  PIN_BELOW,
  SmdParts,
  type Board,
  type Smd,
} from './_sensor-module-kit';
import IcQfp from './ic-qfp';

interface BreakoutSpec {
  board: Board;
  mask: string;
  labels: string[];
  title: string;
  titleAt: Point;
  parts: Smd[];
  /** The component the pins lead to. */
  chip: Point;
  chipPads?: PcbPad[];
}

export interface Breakout extends BreakoutSpec {
  pins: Point[];
  layout: PcbLayout;
}

function breakout(s: BreakoutSpec): Breakout {
  const { board, labels } = s;
  const pins = labels.map((_, i): Point => [
    board.width / 2 + (i - (labels.length - 1) / 2) * 2.54,
    board.height - 1.6,
  ]);
  const traces: PcbTrace[] = pins.map((p, i) => {
    const t = i - (labels.length - 1) / 2;
    const x = s.chip[0] + t * 1.1;
    const y = s.chip[1] + 2.6;
    return {
      points: [p, [p[0], p[1] - 1.6], [x, Math.min(y + Math.abs(t) * 0.5, p[1] - 2)], [x, y]],
      width: 0.25,
    };
  });
  const pads: PcbPad[] = pins.map((p, i) => ({
    at: p,
    drill: 1,
    size: 1.7,
    ...(i === 0 ? { shape: 'square' as const } : {}),
  }));
  for (const p of s.parts)
    for (const k of p.kind === 'reg' ? [] : [-1, 1])
      pads.push({
        at: p.turn ? [p.at[0], p.at[1] + k * 0.8] : [p.at[0] + k * 0.8, p.at[1]],
        size: p.turn ? [1, 0.8] : [0.8, 1],
        shape: 'rect',
      });
  pads.push(...(s.chipPads ?? []));
  return {
    ...s,
    pins,
    layout: {
      width: board.width,
      height: board.height,
      thickness: board.thickness,
      corner: 0.8,
      copper: 'both',
      mask: s.mask,
      finish: 'enig',
      pads,
      traces,
      holes: [
        { at: [2.2, 2.2], drill: 2.2 },
        { at: [board.width - 2.2, 2.2], drill: 2.2 },
      ],
      silk: [
        ...labels.map((text, i) => ({
          kind: 'text' as const,
          at: [pins[i]![0], pins[i]![1] - 1.45] as Point,
          text,
          size: 0.72,
          rotation: 90,
          align: 'left' as const,
        })),
        { kind: 'text', at: s.titleAt, text: s.title, size: 0.95 },
      ],
    },
  };
}

const SENSOR = breakout({
  board: { width: 15, height: 15, thickness: 1.6 },
  mask: '#3a1450',
  labels: ['VCC', 'GND', 'SCL', 'SDA'],
  title: 'T + UR',
  titleAt: [7.5, 1.3],
  chip: [7.5, 4.9],
  parts: [
    { at: [3, 6.4], kind: 'c', turn: true },
    { at: [12, 5.4], kind: 'r', turn: true },
    { at: [12, 8.2], kind: 'r', turn: true },
  ],
});

const FLASH = breakout({
  board: { width: 19, height: 17, thickness: 1.6 },
  mask: 'azul',
  labels: ['VCC', 'CS', 'MISO', 'MOSI', 'SCK', 'GND'],
  title: 'FLASH SPI',
  titleAt: [9.5, 1.2],
  chip: [9.5, 5.8],
  chipPads: [-1, 1].flatMap((s) =>
    [-1.5, -0.5, 0.5, 1.5].map((k) => ({
      at: [9.5 + k * 1.27, 5.8 + s * 2.7] as Point,
      size: [0.6, 1.5] as Point,
      shape: 'rect' as const,
    })),
  ),
  parts: [
    { at: [2.6, 7], kind: 'c', turn: true },
    { at: [16.4, 7], kind: 'r', turn: true },
  ],
});

const OLED = breakout({
  board: { width: 27.3, height: 27.8, thickness: 1.2 },
  mask: '#0c1f4a',
  labels: ['GND', 'VCC', 'SCL', 'SDA'],
  title: '',
  titleAt: [13.6, 1],
  chip: [13.6, 21],
  parts: [],
});

/** Where pin `i` of a module lands, relative to the module's centre. */
export function pinOffset(module: 'sensor' | 'flash' | 'oled', i: number): Vec3 {
  const b = { sensor: SENSOR, flash: FLASH, oled: OLED }[module];
  return at(b.board, b.pins[i]!, 0);
}
/** Depth of the pins inside a breadboard or header. */
export const MODULE_SEAT = PIN_BELOW;
export const MODULE_TOP = (module: 'sensor' | 'flash' | 'oled') =>
  BOARD_Y + { sensor: SENSOR, flash: FLASH, oled: OLED }[module].board.thickness;

function ModuleBoard({ spec, children }: { spec: Breakout; children?: ReactNode }) {
  const top = BOARD_Y + spec.board.thickness;
  return (
    <group>
      <HeaderPins board={spec.board} pins={spec.pins} />
      <group position={[0, BOARD_Y, 0]}>
        <PrintedCircuitBoard layout={spec.layout} />
      </group>
      {spec.parts.length > 0 && <SmdParts board={spec.board} parts={spec.parts} y={top} />}
      <group position={at(spec.board, spec.chip, top)}>{children}</group>
    </group>
  );
}

/** Temperature and humidity sensor: 2,5 × 2,5 mm package with the opening to the air. */
export function SensorModule() {
  return (
    <ModuleBoard spec={SENSOR}>
      <mesh position={[0, 0.45, 0]}>
        <boxGeometry args={[2.5, 0.9, 2.5]} />
        <Material preset="epoxyBlack" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.91, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.45, 0.72, 40]} />
        <Material preset="gold" />
      </mesh>
      <mesh position={[0, 0.905, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.5, 32]} />
        <Material color="#6f4b2b" roughness={0.25} clearcoat={1} />
      </mesh>
    </ModuleBoard>
  );
}

export function FlashModule() {
  return (
    <ModuleBoard spec={FLASH}>
      <IcQfp package="soic" pins={8} code="SPI 128M" dateCode="2629" />
    </ModuleBoard>
  );
}

/** 128 × 64 monochrome OLED: text lines separated by `|`; an empty text is a dark screen. */
export function OledModule({ text = '', color = '#bfe6ff' }: { text?: string; color?: string }) {
  const lines = useMemo(() => text.split('|'), [text]);
  const screen = useCanvasTexture(
    (ctx, w, h) => {
      ctx.fillStyle = '#05070b';
      ctx.fillRect(0, 0, w, h);
      if (!text) return;
      ctx.fillStyle = color;
      const big = lines.length > 2 ? 0 : -1;
      const row = h / (lines.length + 0.5);
      lines.forEach((line, i) =>
        fitText(ctx, line, w / 2, row * (i + 0.75), w * 0.94, row * (i === big ? 0.95 : 0.8), {
          weight: 600,
          family: i === 0 ? FONT_SANS : FONT_MONO,
        }),
      );
      // Pixel grid: 128 × 64 dots, dark gaps between them.
      ctx.fillStyle = 'rgba(0,0,0,0.38)';
      const p = w / 128;
      for (let x = 0; x < w; x += p) ctx.fillRect(x, 0, p * 0.22, h);
      for (let y = 0; y < h; y += p) ctx.fillRect(0, y, w, p * 0.22);
    },
    `oled-${text}-${color}`,
    { width: 1024, height: 512, fonts: [`600 40px ${FONT_SANS}`, `600 40px ${FONT_MONO}`] },
  );
  const top = MODULE_TOP('oled');
  return (
    <group>
      <ModuleBoard spec={OLED} />
      {/* Glass: active area 21,7 × 10,9 mm in a 26,7 × 19,3 mm panel. */}
      <mesh position={[0, top + 0.75, -1.7]}>
        <boxGeometry args={[26.7, 1.5, 19.3]} />
        <Material color="#0a0c11" roughness={0.06} clearcoat={1} clearcoatRoughness={0.03} />
      </mesh>
      <mesh
        position={[0, top + 1.515, -2.6]}
        rotation={[-Math.PI / 2, 0, 0]}
        userData={{ noShadow: true }}
      >
        <planeGeometry args={[21.7, 10.9]} />
        <meshStandardMaterial
          color="#05070b"
          emissive="#ffffff"
          emissiveMap={screen}
          emissiveIntensity={text ? 1.5 : 0.2}
          roughness={0.12}
        />
      </mesh>
      {/* Flex cable folding under the glass. */}
      <mesh position={[0, top + 0.2, 8.6]}>
        <boxGeometry args={[12, 0.25, 2.6]} />
        <Material color="#a8702c" roughness={0.35} metalness={0.3} />
      </mesh>
    </group>
  );
}
