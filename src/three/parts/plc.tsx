/**
 * Generic compact PLC with 8 digital inputs (24 V DC) and 4 relay outputs, for
 * a 35 mm DIN rail. Outline typical of the class (about 108 wide, 90 high and
 * 58 deep over the rail); no manufacturer's product is copied. Inside, the
 * usual three layers: the power and relay board at the back, the processor
 * board in front of it and the front cover with the status lights.
 */
import { Anchor, Explode } from '../core/view';
import { emission } from '../fx/glow';
import { Material } from '../materials/Material';
import type { PartAnnotation, PartMeta } from '../types';
import { mergeAll } from './_em-geometry';
import {
  mmText,
  moulded,
  Print,
  rodZ,
  slab,
  terminalScrew,
  wellPlate,
  type PrintLabel,
} from './_panel-kit';
import { useGeometrySet } from './_power-shared';

export interface PlcProps {
  /** RUN (green) or STOP. */
  running?: boolean;
  /** Inputs that are on, one bit each: 1 = I0, 2 = I1, 4 = I2… */
  inputs?: number;
  /** Outputs that are on, one bit each: 1 = Q0… */
  outputs?: number;
}

const W = 108;
const H = 90;
const D = 58;
const INPUT_X = Array.from({ length: 10 }, (_, i) => -45 + i * 10);
const INPUT_NAMES = ['24V', '0V', 'I0', 'I1', 'I2', 'I3', 'I4', 'I5', 'I6', 'I7'];
const OUTPUT_X = Array.from({ length: 8 }, (_, i) => -42 + i * 12);
const OUTPUT_NAMES = ['Q0', 'Q0', 'Q1', 'Q1', 'Q2', 'Q2', 'Q3', 'Q3'];
const RELAY_X = [-36, -12, 12, 36];
const ROW_Y = 36;
const SCREW_Z = 38;

const bits = (value: unknown, count: number) => {
  const n = Math.max(0, Math.floor(Number(value) || 0));
  return Array.from({ length: count }, (_, i) => Math.floor(n / 2 ** i) % 2 === 1);
};
const listed = (on: boolean[], letter: string) => {
  const names = on.flatMap((v, i) => (v ? [`${letter}${i}`] : []));
  return names.length ? names.join(', ') : 'nenhuma';
};

export const meta: PartMeta = {
  id: 'plc',
  label: 'CLP compacto',
  category: 'placas',
  summary:
    'CLP genérico de trilho DIN, com 8 entradas digitais de 24 V, 4 saídas a relé, LEDs de estado e, por dentro, as placas de processador e de potência.',
  defaults: { running: true, inputs: 2, outputs: 1 },
  controls: {
    running: { kind: 'toggle', label: 'Em RUN' },
    inputs: { kind: 'number', label: 'Entradas (um bit por entrada)', min: 0, max: 255, step: 1 },
    outputs: { kind: 'number', label: 'Saídas (um bit por saída)', min: 0, max: 15, step: 1 },
  },
  annotations: () => {
    const at: [number, number, number] = [0, 0, 0];
    const notes: PartAnnotation[] = [
      { at, anchor: 'entradas', text: 'Bornes de alimentação 24 V e das entradas I0 a I7' },
      { at, anchor: 'saidas', text: 'Bornes das saídas a relé: um contato seco por par' },
      { at, anchor: 'leds', text: 'LEDs de entrada e de saída: o primeiro lugar a olhar' },
      { at, anchor: 'estado', text: 'RUN executa o programa; em STOP as saídas ficam desligadas' },
      { at, anchor: 'porta', text: 'Porta de programação e rede' },
      { at, anchor: 'cpu', text: 'Processador: roda o ciclo de varredura', exploded: true },
      { at, anchor: 'memoria', text: 'Memória: guarda o programa sem energia', exploded: true },
      { at, anchor: 'opto', text: 'Optoacopladores: isolam as entradas', exploded: true },
      { at, anchor: 'rele', text: 'Relés de saída: comandam a bobina do contator', exploded: true },
      { at, anchor: 'fonte', text: 'Fonte interna: capacitores e bobina', exploded: true },
      { at, anchor: 'trava', text: 'Trava do trilho DIN', exploded: true },
    ];
    return notes;
  },
  explode: true,
  cutaway: true,
  describe: (p) => {
    const running = p.running !== false;
    return `CLP compacto genérico com 8 entradas e 4 saídas a relé, em ${running ? 'RUN' : 'STOP'}. Entradas ligadas: ${listed(bits(p.inputs, 8), 'I')}. Saídas ligadas: ${listed(running ? bits(p.outputs, 4) : [], 'Q')}.`;
  },
  // From the side enough for the layers to separate in the exploded view.
  view: [1.15, 0.5, 0.85],
};

function Led({ x, y, on, color }: { x: number; y: number; on: boolean; color: string }) {
  return (
    <mesh position={[x, y, D + 0.4]}>
      <boxGeometry args={[4, 2.6, 1]} />
      <Material
        color={on ? color : '#4a4f55'}
        roughness={0.35}
        {...emission(color, on ? 0.9 : 0)}
      />
    </mesh>
  );
}

export default function Plc(props: PlcProps) {
  const p = { ...meta.defaults, ...props } as Required<PlcProps>;
  const running = !!p.running;
  const inputs = bits(p.inputs, 8);
  const outputs = bits(p.outputs, 4).map((v) => v && running);

  const geo = useGeometrySet(() => {
    const back = mergeAll([
      moulded(-W / 2, W / 2, 19, H / 2, 0, 8),
      moulded(-W / 2, W / 2, -H / 2, -19, 0, 8),
      slab(-W / 2 + 1, W / 2 - 1, -19, 19, 7, 8.5),
      ...[-1, 1].flatMap((s) => [
        moulded(s * (W / 2) - (s > 0 ? 2 : 0), s * (W / 2) + (s > 0 ? 0 : 2), -45, 45, 7, 30, 0.5),
        moulded(-W / 2, W / 2, s * 45 - (s > 0 ? 2 : 0), s * 45 + (s > 0 ? 0 : 2), 7, 30, 0.5),
      ]),
    ]);
    const foot = moulded(-10, 10, -48, -20, 1, 5, 0.5);
    // Front cover: raised centre with the lights, and walls between terminals.
    const cover = mergeAll([
      moulded(-W / 2, W / 2, -27, 27, D - 3, D, 0.8),
      ...[-1, 1].flatMap((s) => [
        moulded(-W / 2, W / 2, s * 26 - 1, s * 26 + 1, 30, D - 2, 0.5),
        moulded(s * (W / 2) - (s > 0 ? 2 : 0), s * (W / 2) + (s > 0 ? 0 : 2), -27, 27, 30, D - 2),
        moulded(s * (W / 2) - (s > 0 ? 2 : 0), s * (W / 2) + (s > 0 ? 0 : 2), -45, 45, 30, 40),
      ]),
    ]);
    const port = slab(34, 49, -19, -5, D - 1, D + 1.5);
    const plates = mergeAll([
      wellPlate(
        -W / 2,
        W / 2,
        27,
        45,
        40,
        44,
        INPUT_X.map((x) => ({ x, y: ROW_Y, r: 3.6 })),
      ),
      wellPlate(
        -W / 2,
        W / 2,
        -45,
        -27,
        40,
        44,
        OUTPUT_X.map((x) => ({ x, y: -ROW_Y, r: 3.6 })),
      ),
    ]);
    const screws = mergeAll([
      ...INPUT_X.flatMap((x) => terminalScrew(x, ROW_Y, SCREW_Z, 3)),
      ...OUTPUT_X.flatMap((x) => terminalScrew(x, -ROW_Y, SCREW_Z, 3)),
    ]);
    const powerBoard = slab(-51, 51, -42, 42, 12, 13.6);
    const relays = mergeAll(RELAY_X.map((x) => moulded(x - 9, x + 9, -34, -12, 13.6, 28, 1)));
    const supply = mergeAll([
      rodZ(5, -38, 22, 13.6, 29),
      rodZ(5, -24, 22, 13.6, 29),
      rodZ(3.5, -12, 28, 13.6, 24),
    ]);
    const choke = rodZ(8, 14, 24, 13.6, 23);
    const cpuBoard = slab(-49, 49, -22, 40, 33, 34.6);
    const cpu = moulded(-8, 8, -6, 10, 34.6, 37, 0.3);
    const memory = slab(14, 23, -2, 9, 34.6, 36.4);
    const optos = mergeAll(INPUT_X.slice(2).map((x) => slab(x - 2.6, x + 2.6, 22, 30, 34.6, 37.4)));
    const pins = mergeAll(
      Array.from({ length: 12 }, (_, i) =>
        [-1, 1].map((s) => slab(-7 + i * 1.2, -6.4 + i * 1.2, 2 + s * 8, 2 + s * 10.5, 34.6, 35.4)),
      ).flat(),
    );
    return {
      back,
      foot,
      cover,
      port,
      plates,
      screws,
      powerBoard,
      relays,
      supply,
      choke,
      cpuBoard,
      cpu,
      memory,
      optos,
      pins,
    };
  }, []);

  const terminals: PrintLabel[] = [
    ...INPUT_NAMES.map((text, i) => ({
      text,
      at: [INPUT_X[i]!, 29.4, 44.1] as [number, number, number],
      w: 8,
      h: 3,
    })),
    ...OUTPUT_NAMES.map((text, i) => ({
      text,
      at: [OUTPUT_X[i]!, -29.4, 44.1] as [number, number, number],
      w: 9,
      h: 3,
    })),
  ];
  const face: PrintLabel[] = [
    {
      at: [-30, -16, D + 0.1],
      w: 40,
      h: 12,
      draw: (ctx) => {
        mmText(ctx, 'CLP', 1, 4, 6, 'left', 800);
        mmText(ctx, '8 DI 24 V · 4 DO relé', 1, 10, 2.6, 'left', 600);
      },
    },
    ...inputs.map((_, i) => ({
      text: `I${i}`,
      at: [-44 + i * 8, 13, D + 0.1] as [number, number, number],
      w: 6,
      h: 3,
    })),
    ...outputs.map((_, i) => ({
      text: `Q${i}`,
      at: [-44 + i * 8, -1, D + 0.1] as [number, number, number],
      w: 6,
      h: 3,
    })),
    { text: 'RUN', at: [30, 13, D + 0.1], w: 9, h: 3 },
    { text: 'STOP', at: [43, 13, D + 0.1], w: 11, h: 3 },
  ];

  return (
    <group position={[0, H / 2 + 3, -D / 2]}>
      <Explode offset={[0, 0, 82]}>
        <mesh geometry={geo.cover}>
          <Material color="#d5d8da" roughness={0.5} clip cutColor="#a9adb0" />
        </mesh>
        <mesh geometry={geo.port}>
          <Material color="#25272b" roughness={0.4} clip />
        </mesh>
        <Print labels={face} name="plc|face" clip />
        {inputs.map((on, i) => (
          <Led key={i} x={-44 + i * 8} y={17} on={on} color="#3ddc6a" />
        ))}
        {outputs.map((on, i) => (
          <Led key={i} x={-44 + i * 8} y={3} on={on} color="#ffb22e" />
        ))}
        <Led x={30} y={17} on={running} color="#3ddc6a" />
        <Led x={43} y={17} on={!running} color="#ff4a3d" />
        <Anchor name="leds" position={[-20, 17, D + 1]} />
        <Anchor name="estado" position={[36, 19, D + 1]} />
        <Anchor name="porta" position={[42, -12, D + 2]} />
      </Explode>

      <Explode offset={[0, 0, 55]} delay={0.08}>
        <mesh geometry={geo.plates}>
          <Material color="#c3c7ca" roughness={0.5} clip cutColor="#94989b" />
        </mesh>
        <mesh geometry={geo.screws}>
          <Material preset="zinc" color="#d3d2c6" roughness={0.3} clip cutColor="#8c8c84" />
        </mesh>
        <Print labels={terminals} name="plc|bornes" clip />
        <Anchor name="entradas" position={[INPUT_X[2]!, 45, 42]} />
        <Anchor name="saidas" position={[OUTPUT_X[0]!, -45, 42]} />
      </Explode>

      <Explode offset={[0, 0, 24]} delay={0.16}>
        <mesh geometry={geo.cpuBoard}>
          <Material preset="solderMask" clip cutColor="#c3b47a" />
        </mesh>
        <mesh geometry={geo.cpu}>
          <Material preset="epoxyBlack" clip />
        </mesh>
        <mesh geometry={geo.memory}>
          <Material preset="epoxyBlack" clip />
        </mesh>
        <mesh geometry={geo.optos}>
          <Material preset="absWhite" clip />
        </mesh>
        <mesh geometry={geo.pins}>
          <Material preset="tin" clip />
        </mesh>
        <Anchor name="cpu" position={[0, 2, 38]} />
        <Anchor name="memoria" position={[19, 4, 37]} />
        <Anchor name="opto" position={[INPUT_X[8]!, 26, 38]} />
      </Explode>

      <Explode offset={[0, 0, -8]} delay={0.24}>
        <mesh geometry={geo.powerBoard}>
          <Material preset="solderMaskBlue" clip cutColor="#c3b47a" />
        </mesh>
        <mesh geometry={geo.relays}>
          <Material preset="pbtBlue" clip cutColor="#1d4a8c" />
        </mesh>
        <mesh geometry={geo.supply}>
          <Material preset="sleeve" clip />
        </mesh>
        <mesh geometry={geo.choke}>
          <Material preset="copper" clip />
        </mesh>
        <Anchor name="rele" position={[RELAY_X[3]!, -23, 29]} />
        <Anchor name="fonte" position={[-31, 22, 30]} />
      </Explode>

      <Explode offset={[0, 0, -40]} delay={0.32}>
        <mesh geometry={geo.back}>
          <Material color="#3a3e44" roughness={0.6} clip cutColor="#5a5e65" />
        </mesh>
        <mesh geometry={geo.foot}>
          <Material color="#1e1f22" roughness={0.5} clip />
        </mesh>
        <Anchor name="trava" position={[0, -47, 3]} />
      </Explode>
    </group>
  );
}
