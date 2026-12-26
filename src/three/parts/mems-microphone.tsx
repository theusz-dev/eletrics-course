/**
 * I2S MEMS microphone breakout, the small generic board used for voice
 * projects: about 14 × 17 mm, 1,6 mm thick, six pins in a row at 2,54 mm
 * (SEL, LRCL, DOUT, BCLK, GND, 3V) and one Ø 2,5 mm mounting hole. The
 * microphone is a 4 × 3 × 1 mm metal-lidded package with the sound port on
 * top; inside, a silicon membrane over a perforated back plate (a tiny
 * capacitor that changes with the sound) and the chip that turns it into a
 * 1-bit stream and then into I2S words. A decoupling capacitor and a
 * pull-down sit beside it. Typical dimensions; no maker's marking. Exploded
 * view: the lid lifts and shows the membrane and the converter chip.
 */
import { Anchor, Explode } from '../core/view';
import { Material } from '../materials/Material';
import { PrintedCircuitBoard } from '../pcb/PrintedCircuitBoard';
import type { PcbLayout, Point } from '../pcb/layout';
import { axialLathe } from '../shapes/geometry';
import { useDisposable } from '../shapes/Wire';
import type { PartMeta, Vec3 } from '../types';
import { roundedBox } from './_em-geometry';
import { BOARD_Y, HeaderPins, PIN_PITCH, SmdParts, at, type Smd } from './_sensor-module-kit';

const BOARD = { width: 17, height: 14, thickness: 1.6 };
const LABELS = ['SEL', 'LRCL', 'DOUT', 'BCLK', 'GND', '3V'];
const PINS: Point[] = LABELS.map((_, i) => [2.15 + i * PIN_PITCH, 12.3]);
const MIC: Point = [8.5, 5.4];
const MIC_SIZE = { w: 4, d: 3, h: 1 };
const PORT = 0.5;
const TOP = BOARD_Y + BOARD.thickness;

const SMD: Smd[] = [
  { at: [4.3, 5.4], kind: 'c', turn: true },
  { at: [12.8, 5.4], kind: 'r', turn: true },
];

const LAYOUT: PcbLayout = {
  ...BOARD,
  corner: 1,
  mask: 'preta',
  pads: [
    ...PINS.map((p, i) => ({
      id: `J1.${LABELS[i]}`,
      at: p,
      drill: 1,
      size: 1.7,
      shape: i === 0 ? ('square' as const) : ('round' as const),
    })),
    {
      at: [MIC[0] - 1.4, MIC[1] + 1.1] as Point,
      size: [0.7, 0.5] as Point,
      shape: 'rect' as const,
    },
    {
      at: [MIC[0] + 1.4, MIC[1] + 1.1] as Point,
      size: [0.7, 0.5] as Point,
      shape: 'rect' as const,
    },
  ],
  holes: [{ at: [14.6, 2.4], drill: 2.5 }],
  traces: [
    {
      points: [
        [14.85, 12.3],
        [14.85, 9],
        [12.8, 7.5],
        [9.9, 6.5],
      ],
      width: 0.4,
    },
    {
      points: [
        [7.23, 12.3],
        [7.23, 8.6],
        [7.1, 6.5],
      ],
      width: 0.3,
    },
    {
      points: [
        [4.69, 12.3],
        [4.69, 9.5],
        [6.4, 7.2],
      ],
      width: 0.3,
    },
    {
      points: [
        [9.77, 12.3],
        [9.77, 8.6],
        [8.6, 6.8],
      ],
      width: 0.3,
    },
  ],
  pours: [
    {
      outline: [
        [0.6, 0.6],
        [16.4, 0.6],
        [16.4, 13.4],
        [0.6, 13.4],
      ],
      side: 'bottom',
      net: 'GND',
      clearance: 0.5,
    },
  ],
  silk: [
    ...LABELS.map((label, i) => ({
      kind: 'text' as const,
      at: [PINS[i]![0], 10.4] as Point,
      text: label,
      size: 0.6,
    })),
    { kind: 'rect', at: MIC, size: [MIC_SIZE.w + 0.8, MIC_SIZE.d + 0.8], width: 0.12 },
    { kind: 'text', at: [3, 1.6], text: 'I2S MIC', size: 0.8, align: 'left' },
  ],
};

export const meta: PartMeta = {
  id: 'mems-microphone',
  label: 'Módulo de microfone MEMS (I2S)',
  category: 'sensores',
  summary:
    'Placa pequena com um microfone MEMS digital: membrana de silício e conversor dentro de uma cápsula de 4 × 3 mm, saída I2S e seis pinos.',
  defaults: {},
  annotations: [
    { at: [0, 0, 0], anchor: 'mic-port', text: 'Furo do som: não pode ser tampado' },
    {
      at: [0, 0, 0],
      anchor: 'mic-membrane',
      text: 'Membrana de silício sobre uma placa furada: um capacitor que muda com o som',
      exploded: true,
    },
    {
      at: [0, 0, 0],
      anchor: 'mic-asic',
      text: 'Chip conversor: entrega o som já digital, em palavras I2S',
      exploded: true,
    },
    {
      at: [0, 0, 0],
      anchor: 'mic-pins',
      text: 'Pinos: canal (SEL), relógios (LRCL e BCLK), dados (DOUT) e 3,3 V',
    },
  ],
  explode: true,
  describe: () =>
    'Módulo de microfone digital de 17 × 14 mm, placa preta com seis pinos em fila: SEL (escolhe o canal esquerdo ou direito), LRCL e BCLK (os relógios do I2S), DOUT (os dados), GND e 3V. No meio, a cápsula MEMS de 4 × 3 × 1 mm, com tampa metálica e o furo do som em cima. Dentro dela há uma membrana de silício sobre uma placa furada e um chip que transforma o som em números, que a placa manda pelo I2S. Ao lado, um capacitor de desacoplamento e um resistor.',
  view: [0.5, 0.95, 1],
};

export default function MemsMicrophone() {
  const micAt = at(BOARD, MIC, 0);
  const lid = useDisposable(() => {
    const g = roundedBox(MIC_SIZE.w, MIC_SIZE.h - 0.25, MIC_SIZE.d, 0.25, 0.08);
    return g;
  }, []);
  const membrane = useDisposable(
    () =>
      axialLathe(
        [
          [0, 0.05],
          [0.55, 0.06],
          [0.6, 0],
          [0, 0],
        ],
        32,
      ),
    [],
  );
  const portAt: Vec3 = [micAt[0] - 0.8, TOP + MIC_SIZE.h, micAt[2]];
  return (
    <group>
      <group position={[0, BOARD_Y, 0]}>
        <PrintedCircuitBoard layout={LAYOUT} />
      </group>
      <SmdParts board={BOARD} parts={SMD} y={TOP} />
      <group position={[micAt[0], TOP, micAt[2]]}>
        {/* Laminate base of the package with the pads. */}
        <mesh position={[0, 0.125, 0]}>
          <boxGeometry args={[MIC_SIZE.w, 0.25, MIC_SIZE.d]} />
          <Material color="#3f3524" roughness={0.6} />
        </mesh>
        {/* Membrane over the back plate, and the converter chip. */}
        <group position={[-0.8, 0.25, 0]}>
          <mesh position={[0, 0.06, 0]}>
            <boxGeometry args={[1.5, 0.12, 1.5]} />
            <Material color="#6b7785" metalness={0.5} roughness={0.35} />
          </mesh>
          <mesh geometry={membrane} position={[0, 0.12, 0]}>
            <Material color="#b8c2cc" metalness={0.6} roughness={0.25} />
          </mesh>
          <Anchor name="mic-membrane" position={[0, 0.25, 0]} />
        </group>
        <mesh position={[0.9, 0.25 + 0.1, 0]}>
          <boxGeometry args={[1.1, 0.2, 1.1]} />
          <Material preset="epoxyBlack" />
        </mesh>
        <Anchor name="mic-asic" position={[0.9, 0.5, 0]} />
        <Explode offset={[0, 5, 0]}>
          <group position={[0, 0.25, 0]}>
            <mesh geometry={lid}>
              <Material preset="nickel" roughness={0.3} />
            </mesh>
            {/* Sound port: a dark disc on the lid. */}
            <mesh position={[-0.8, MIC_SIZE.h - 0.25 + 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <circleGeometry args={[PORT / 2, 24]} />
              <meshBasicMaterial color="#050505" />
            </mesh>
          </group>
          <Anchor name="mic-port" position={[portAt[0] - micAt[0], MIC_SIZE.h, 0]} />
        </Explode>
      </group>
      <HeaderPins board={BOARD} pins={PINS} />
      <Anchor name="mic-pins" position={[0, 1.5, PINS[0]![1] - BOARD.height / 2]} />
    </group>
  );
}
