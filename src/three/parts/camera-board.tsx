/**
 * Wi-Fi microcontroller board with a camera, in the common generic layout
 * used for TinyML vision projects: a 27 × 40,5 mm board, 1,2 mm thick, with
 * two rows of eight pins underneath (rows 22,86 mm apart), the shielded
 * module (dual-core processor, Wi-Fi, flash and PSRAM, 17 × 17 × 2,6 mm),
 * a Wi-Fi antenna drawn in copper at the far end, a microSD slot, a white
 * flash LED, a reset button and the camera: a 24-pin flexible cable to a
 * small 8,5 × 8,5 mm module with an M8-style lens barrel over the image
 * sensor. Typical dimensions; no maker's marking. Exploded view: the
 * camera lifts and its lens comes off the sensor.
 */
import { Anchor, Explode } from '../core/view';
import { Material } from '../materials/Material';
import { PrintedCircuitBoard } from '../pcb/PrintedCircuitBoard';
import type { PcbLayout, Point } from '../pcb/layout';
import { axialLathe } from '../shapes/geometry';
import { useDisposable } from '../shapes/Wire';
import type { PartMeta, Vec3 } from '../types';
import { mergeAll, roundedBox } from './_em-geometry';
import { GlowSprite, emission } from '../fx/glow';
import { BOARD_Y, HeaderPins, PIN_PITCH, SmdParts, at, box, type Smd } from './_sensor-module-kit';

export interface CameraBoardProps {
  /** Flash LED on. */
  flash?: boolean;
}

const BOARD = { width: 27, height: 40.5, thickness: 1.2 };
const TOP = BOARD_Y + BOARD.thickness;
const ROW_X = [2.07, 2.07 + 22.86];
const PINS: Point[][] = ROW_X.map((x) =>
  Array.from({ length: 8 }, (_, i) => [x, 18.5 + i * PIN_PITCH] as Point),
);
const SHIELD = { at: [13.5, 12.5] as Point, w: 17, d: 17, h: 2.6 };
const CAMERA = { at: [13.5, 29.5] as Point, size: 8.5, h: 2.2 };
const LENS = { r: 3.6, h: 4.5 };
const SD = { at: [13.5, 30] as Point, w: 14.5, d: 15, h: 1.6 };
const LED: Point = [21.5, 37.5];
const BUTTON: Point = [5, 37.5];

const SMD: Smd[] = [
  { at: [5, 23], kind: 'reg', turn: true },
  { at: [5, 27], kind: 'c', turn: true },
  { at: [22, 23], kind: 'c', turn: true },
  { at: [22, 26.5], kind: 'r', turn: true },
  { at: [22, 33.5], kind: 'r' },
];

const LAYOUT: PcbLayout = {
  ...BOARD,
  corner: 0.8,
  mask: 'preta',
  pads: [
    ...PINS.flat().map((p, i) => ({
      at: p,
      drill: 1,
      size: 1.7,
      shape: i === 0 ? ('square' as const) : ('round' as const),
    })),
  ],
  traces: [
    // Meandered inverted-F antenna at the far end.
    {
      points: [
        [6, 3.5],
        [6, 1.2],
        [10, 1.2],
        [10, 3],
        [12, 3],
        [12, 1.2],
        [14, 1.2],
        [14, 3],
        [16, 3],
        [16, 1.2],
        [18, 1.2],
        [18, 3],
        [20, 3],
        [20, 1.2],
        [22.5, 1.2],
      ],
      width: 0.5,
      side: 'top',
    },
  ],
  pours: [
    {
      outline: [
        [0.6, 4.5],
        [26.4, 4.5],
        [26.4, 39.9],
        [0.6, 39.9],
      ],
      side: 'bottom',
      net: 'GND',
      clearance: 0.5,
    },
  ],
  silk: [
    ...PINS[0]!.map((p, i) => ({
      kind: 'text' as const,
      at: [p[0] + 2.2, p[1]] as Point,
      text: ['5V', 'GND', 'IO12', 'IO13', 'IO15', 'IO14', 'IO2', 'IO4'][i]!,
      size: 0.6,
      align: 'left' as const,
    })),
    ...PINS[1]!.map((p, i) => ({
      kind: 'text' as const,
      at: [p[0] - 2.2, p[1]] as Point,
      text: ['3V3', 'IO16', 'IO0', 'GND', 'VCC', 'U0R', 'U0T', 'GND'][i]!,
      size: 0.6,
      align: 'right' as const,
    })),
    { kind: 'text', at: [4.4, 39.3], text: 'RST', size: 0.7 },
  ],
};

export const meta: PartMeta = {
  id: 'camera-board',
  label: 'Placa Wi-Fi com câmera',
  category: 'placas',
  summary:
    'Placa de 27 × 40,5 mm com processador de dois núcleos, Wi-Fi, memória PSRAM, câmera com cabo flexível, encaixe de microSD e LED de flash.',
  defaults: { flash: false },
  controls: { flash: { kind: 'toggle', label: 'LED de flash aceso' } },
  annotations: [
    { at: [0, 0, 0], anchor: 'cam-lens', text: 'Lente: foca a imagem no sensor' },
    {
      at: [0, 0, 0],
      anchor: 'cam-sensor',
      text: 'Sensor de imagem: milhões de fotodiodos em grade',
      exploded: true,
    },
    {
      at: [0, 0, 0],
      anchor: 'cam-module',
      text: 'Sob a blindagem: processador, Wi-Fi, flash e PSRAM',
    },
    { at: [0, 0, 0], anchor: 'cam-antenna', text: 'Antena de Wi-Fi desenhada no cobre da placa' },
    {
      at: [0, 0, 0],
      anchor: 'cam-led',
      text: 'LED de flash: puxa bastante corrente quando acende',
    },
    {
      at: [0, 0, 0],
      anchor: 'cam-pins',
      text: 'Pinos embaixo: 5 V, 3,3 V, GND, serial e alguns GPIOs',
    },
  ],
  explode: true,
  describe: (p) =>
    `Placa de microcontrolador com câmera, de 27 × 40,5 mm, preta, com duas fileiras de oito pinos por baixo. Numa ponta, a antena de Wi-Fi desenhada no cobre e o módulo blindado com o processador de dois núcleos, a memória flash e a PSRAM. Na outra, o encaixe do cartão microSD, o botão de reinício, o LED branco de flash${p.flash ? ' (aceso)' : ''} e a câmera: um módulo de 8,5 mm com a lente rosqueada sobre o sensor de imagem, ligado à placa por um cabo flexível de 24 vias.`,
  view: [0.55, 0.9, 1],
  animated: false,
};

export default function CameraBoard(props: CameraBoardProps) {
  const p = { ...meta.defaults, ...props };
  const flash = Boolean(p.flash);
  const shieldAt = at(BOARD, SHIELD.at, TOP);
  const camAt = at(BOARD, CAMERA.at, TOP + SD.h);
  const sdAt = at(BOARD, SD.at, TOP);
  const ledAt = at(BOARD, LED, TOP);
  const btnAt = at(BOARD, BUTTON, TOP);

  const shield = useDisposable(() => roundedBox(SHIELD.w, SHIELD.h, SHIELD.d, 0.4, 0.15), []);
  const sd = useDisposable(() => roundedBox(SD.w, SD.h, SD.d, 0.3, 0.1), []);
  const lens = useDisposable(
    () =>
      axialLathe(
        [
          [0, 0],
          [LENS.r, 0],
          [LENS.r, LENS.h - 0.8],
          [LENS.r - 0.6, LENS.h],
          [1.5, LENS.h],
          [1.4, LENS.h - 0.3],
          [0, LENS.h - 0.3],
        ],
        40,
      ),
    [],
  );
  const flex = useDisposable(() => {
    // Ribbon from the camera down to the connector beside the SD slot.
    const [cx, , cz] = camAt;
    return mergeAll([
      box(6, 0.12, 4, cx, TOP + SD.h - 0.12, cz - CAMERA.size / 2 - 2),
      box(6, SD.h, 0.12, cx, TOP, cz - CAMERA.size / 2 - 4),
    ]);
  }, [camAt[0], camAt[2]]);
  const button = useDisposable(
    () => mergeAll([box(3.5, 1.4, 2.5, btnAt[0], TOP, btnAt[2])]),
    [btnAt[0], btnAt[2]],
  );
  const antennaAt: Vec3 = at(BOARD, [14, 2], TOP + 0.05);

  return (
    <group>
      <group position={[0, BOARD_Y, 0]}>
        <PrintedCircuitBoard layout={LAYOUT} />
      </group>
      <SmdParts board={BOARD} parts={SMD} y={TOP} />
      <mesh geometry={shield} position={shieldAt}>
        <Material preset="nickel" roughness={0.32} />
      </mesh>
      <Anchor name="cam-module" position={[shieldAt[0], shieldAt[1] + SHIELD.h, shieldAt[2]]} />
      <Anchor name="cam-antenna" position={antennaAt} />
      <mesh geometry={sd} position={sdAt}>
        <Material preset="steel" roughness={0.35} />
      </mesh>
      <mesh geometry={flex}>
        <Material color="#c98a2b" roughness={0.5} />
      </mesh>
      <mesh geometry={button}>
        <Material preset="absDark" />
      </mesh>
      {/* Flash LED: 3 × 3 mm white package with a yellow phosphor window. */}
      <group position={ledAt}>
        <mesh position={[0, 0.4, 0]}>
          <boxGeometry args={[3, 0.8, 3]} />
          <Material preset="absWhite" />
        </mesh>
        <mesh position={[0, 0.81, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[1.1, 24]} />
          <Material color="#f2d36b" roughness={0.4} {...(flash ? emission('#fff6dc', 1) : {})} />
        </mesh>
        {flash && <GlowSprite position={[0, 1.2, 0]} color="#fff6dc" size={14} intensity={1} />}
        <Anchor name="cam-led" position={[0, 0.9, 0]} />
      </group>
      <Explode offset={[0, 8, 0]}>
        <group position={camAt}>
          <mesh position={[0, CAMERA.h / 2, 0]}>
            <boxGeometry args={[CAMERA.size, CAMERA.h, CAMERA.size]} />
            <Material preset="epoxyBlack" />
          </mesh>
          {/* Image sensor die, seen once the lens comes off. */}
          <mesh position={[0, CAMERA.h + 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[3.2, 2.4]} />
            <Material color="#3b2d6b" metalness={0.5} roughness={0.2} />
          </mesh>
          <Anchor name="cam-sensor" position={[0, CAMERA.h + 0.05, 0]} />
          <Explode offset={[0, 7, 0]}>
            <mesh geometry={lens} position={[0, CAMERA.h, 0]}>
              <Material preset="absBlack" />
            </mesh>
            <mesh position={[0, CAMERA.h + LENS.h - 0.29, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <circleGeometry args={[1.4, 32]} />
              <Material color="#1a2a3a" metalness={0.2} roughness={0.05} />
            </mesh>
            <Anchor name="cam-lens" position={[0, CAMERA.h + LENS.h, 0]} />
          </Explode>
        </group>
      </Explode>
      {PINS.map((row, i) => (
        <HeaderPins key={i} board={BOARD} pins={row} />
      ))}
      <Anchor name="cam-pins" position={[at(BOARD, PINS[0]![0]!, 0)[0], 1.5, 0]} />
    </group>
  );
}
