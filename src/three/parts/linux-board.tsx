/**
 * Generic single-board computer for the embedded Linux module (M47): the
 * common 85 × 56 mm "credit card" size, 1,6 mm thick, four M2.5 mounting
 * holes 3,5 mm from the edges. On top: the application processor (BGA,
 * 14 × 14 mm, optional finned heatsink), one LPDDR4 DRAM package, the eMMC
 * (11,5 × 13 mm, the JEDEC BGA-153 footprint), the PMIC, a shielded Wi-Fi
 * and Bluetooth module, a microSD slot at the left edge, the 2 × 20 GPIO
 * header (2,54 mm), the 3-pin serial console header (GND, TX, RX), a BOOT
 * button, PWR and ACT LEDs, a USB-C power input and, at the right edge,
 * two USB-A jacks and the RJ45 Ethernet jack with magnetics. Typical
 * dimensions; no maker's names or logos.
 */
import { CylinderGeometry } from 'three';
import { GlowSprite } from '../fx/glow';
import { Anchor, Explode } from '../core/view';
import { Material } from '../materials/Material';
import { FONT_MONO, FONT_SANS, fitText, useCanvasTexture } from '../materials/textures';
import { PrintedCircuitBoard } from '../pcb/PrintedCircuitBoard';
import type { PcbLayout, Point } from '../pcb/layout';
import { useDisposable } from '../shapes/Wire';
import type { PartMeta, Vec3 } from '../types';
import { mergeAll, roundedBox } from './_em-geometry';
import { Rj45Jack, UsbAJack } from './_jacks';
import {
  ChipParts,
  CrystalHc49,
  SmdButton,
  SmdLed,
  SMD_LED_TOP,
  type ChipItem,
} from './_mcu-parts';
import { at, box, SmdParts, type Smd } from './_sensor-module-kit';
import UsbCReceptacle from './usb-c-receptacle';

export interface LinuxBoardProps {
  /** Board powered: PWR LED lit. */
  power?: boolean;
  /** ACT LED lit (reading the card or eMMC). */
  activity?: boolean;
  /** Finned heatsink on the processor. */
  heatsink?: boolean;
  /** A microSD card in the slot. */
  card?: boolean;
}

const BOARD = { width: 85, height: 56, thickness: 1.6 };
/** The board stands on 3 mm standoffs so the bottom parts clear the bench. */
const Y0 = 3;
const TOP = Y0 + BOARD.thickness;
const PITCH = 2.54;

const SOC = { at: [34, 30] as Point, s: 14, h: 1.3 };
const DRAM = { at: [51, 30] as Point, w: 12, d: 11, h: 1 };
const EMMC = { at: [18, 33] as Point, w: 11.5, d: 13, h: 0.9 };
const PMIC = { at: [20, 18] as Point, s: 6, h: 0.9 };
const WIFI = { at: [55, 13] as Point, w: 12, d: 12, h: 2 };
const SD = { at: [6.5, 30] as Point, w: 11, d: 12, h: 1.5 };
const GPIO0: Point = [8, 3.4];
const UART: Point[] = [0, 1, 2].map((i) => [34 + i * PITCH, 51] as Point);
const USBC = { at: [12, 53] as Point, w: 9, d: 7.5, h: 3.2 };
const USBA = [16, 30].map((y) => ({ at: [76.5, y] as Point, w: 14.5, d: 17, h: 7 }));
const RJ45 = { at: [75, 46] as Point, w: 16, d: 21, h: 13.5 };
const LEDS = { pwr: [4, 45] as Point, act: [4, 48.5] as Point };
const BOOT: Point = [24, 51];

const SMD: Smd[] = [
  ...[0, 1, 2, 3, 4, 5].map((i) => ({ at: [26 + i * 2.2, 21] as Point, kind: 'c' as const })),
  { at: [16, 46], kind: 'reg' },
  { at: [20, 46], kind: 'reg' },
  { at: [46, 44], kind: 'r', turn: true },
  { at: [48, 44], kind: 'r', turn: true },
];

/** Decoupling around the processor, the DRAM and the PMIC, in 0402 and 0603. */
const CHIPS: ChipItem[] = (
  [
    ...[0, 1, 2, 3, 4, 5, 6].map((i) => [27.4 + i * 2.2, 40, 90, '0402', 'c']),
    ...[0, 1, 2, 3].map((i) => [24.9, 25 + i * 1.7, 0, '0402', i % 2 ? 'r' : 'c']),
    ...[0, 1, 2, 3, 4].map((i) => [46 + i * 2.5, 37.6, 90, '0402', 'c']),
    ...[0, 1, 2, 3, 4].map((i) => [46 + i * 2.5, 22.6, 90, '0402', i % 3 ? 'c' : 'r']),
    ...[0, 1, 2].map((i) => [13.4, 15 + i * 2.6, 0, '0805', 'c']),
    ...[0, 1, 2].map((i) => [25.8, 14 + i * 2, 0, '0603', 'c']),
    ...[0, 1, 2, 3].map((i) => [62.8, 38 + i * 1.8, 0, '0402', i % 2 ? 'r' : 'c']),
    ...[0, 1, 2].map((i) => [64.4, 15 + i * 2, 0, '0402', 'r']),
    ...[0, 1].map((i) => [64.4, 29 + i * 2, 0, '0402', 'r']),
    ...[0, 1, 2].map((i) => [44.5 + i * 2.2, 50, 90, '0603', 'r']),
  ] as [number, number, number, ChipItem['size'], ChipItem['kind']][]
).map(([x, y, rot, size, kind]) => ({
  at: [x - BOARD.width / 2, y - BOARD.height / 2],
  rot,
  size,
  kind,
}));

/** Shielded inductors of the PMIC's converters. */
const INDUCTORS: Point[] = [
  [17.2, 11.6],
  [21.4, 11.6],
  [25.6, 11.6],
];

/** Parallel routing with 45° corners: `n` lines, `gap` apart across the first leg. */
function bus(points: Point[], n: number, gap: [number, number], width = 0.16) {
  return Array.from({ length: n }, (_, i) => ({
    points: points.map(([x, y]): Point => [x + gap[0] * i, y + gap[1] * i]),
    width,
    side: 'top' as const,
  }));
}

const ROUTES = [
  // Processor to DRAM and eMMC.
  ...bus(
    [
      [41, 25.4],
      [45.5, 25.4],
    ],
    12,
    [0, 0.8],
  ),
  ...bus(
    [
      [27, 28.4],
      [23.6, 28.4],
    ],
    9,
    [0, 0.9],
  ),
  // Processor to the GPIO header.
  ...bus(
    [
      [28.6, 23],
      [28.6, 21.6],
      [30.6, 19.6],
      [30.6, 9],
      [32, 7.6],
    ],
    8,
    [1.27, 0],
  ),
  // Wi-Fi SDIO, USB pairs and the Ethernet pairs.
  ...bus(
    [
      [39.6, 23],
      [39.6, 20],
      [44, 15.6],
      [49, 15.6],
    ],
    4,
    [0.5, 0.5],
  ),
  ...bus(
    [
      [41, 35.4],
      [44.4, 38.8],
      [60, 38.8],
      [63.4, 42],
    ],
    4,
    [-0.4, 0.5],
  ),
  ...bus(
    [
      [58.6, 27],
      [61, 27],
      [66, 22],
      [66, 17],
    ],
    2,
    [0.5, 0.3],
  ),
  ...bus(
    [
      [58.6, 29.4],
      [67.4, 29.4],
    ],
    2,
    [0, 0.55],
  ),
  // Power from the USB-C to the PMIC.
  {
    points: [
      [12, 47],
      [12, 41],
      [9.6, 38.6],
      [9.6, 21],
      [13, 17.6],
    ] as Point[],
    width: 1.1,
    side: 'top' as const,
  },
];

const VIAS = Array.from({ length: 34 }, (_, i) => ({
  at: [3 + ((i * 23.7) % 60), 9.6 + ((i * 11.3) % 44)] as Point,
  drill: 0.3,
  size: 0.6,
}));

const gpioPins: Point[] = Array.from({ length: 40 }, (_, i) => [
  GPIO0[0] + Math.floor(i / 2) * PITCH,
  GPIO0[1] + (i % 2) * PITCH,
]);

const LAYOUT: PcbLayout = {
  ...BOARD,
  corner: 3,
  mask: 'verde',
  finish: 'enig',
  holes: [
    [3.5, 3.5],
    [81.5, 3.5],
    [3.5, 52.5],
    [81.5, 52.5],
  ].map((p) => ({ at: p as Point, drill: 2.75 })),
  pads: [
    ...gpioPins.map((p, i) => ({
      at: p,
      drill: 1,
      size: 1.7,
      shape: i === 0 ? ('square' as const) : ('round' as const),
    })),
    ...UART.map((p, i) => ({
      at: p,
      drill: 1,
      size: 1.7,
      shape: i === 0 ? ('square' as const) : ('round' as const),
    })),
  ],
  traces: [
    ...ROUTES,
    {
      points: [
        [36.54, 51],
        [36.54, 44],
        [34, 41.4],
        [34, 38],
      ],
      width: 0.2,
      side: 'top',
    },
    {
      points: [
        [39.08, 51],
        [39.08, 44],
        [36, 41],
        [36, 38],
      ],
      width: 0.2,
      side: 'top',
    },
  ],
  pours: [
    {
      outline: [
        [1, 8],
        [84, 8],
        [84, 55],
        [1, 55],
      ],
      side: 'bottom',
      net: 'GND',
      clearance: 0.4,
    },
  ],
  vias: VIAS,
  silk: [
    { kind: 'text', at: [8, 8.2], text: '1', size: 1 },
    { kind: 'text', at: [33, 8.2], text: 'GPIO', size: 1.2 },
    { kind: 'text', at: [36.5, 48.2], text: 'UART0', size: 1.1 },
    { kind: 'text', at: [34, 53.6], text: 'GND', size: 0.75 },
    { kind: 'text', at: [36.5, 53.6], text: 'TX', size: 0.75 },
    { kind: 'text', at: [39.1, 53.6], text: 'RX', size: 0.75 },
    { kind: 'text', at: [7.5, 45], text: 'PWR', size: 0.9, align: 'left' },
    { kind: 'text', at: [7.5, 48.5], text: 'ACT', size: 0.9, align: 'left' },
    { kind: 'text', at: [24, 54], text: 'BOOT', size: 0.9 },
    { kind: 'text', at: [12, 48.4], text: '5V', size: 0.9 },
    { kind: 'text', at: [6.5, 22], text: 'SD', size: 0.9 },
    { kind: 'rect', at: [34, 30], size: [16, 16] },
  ] as PcbLayout['silk'],
};

const p3 = (p: Point, h = TOP) => at(BOARD, p, h);

/** Base of the exposed part of a GPIO pin, 1 to 40, in the part's space. */
export const linuxPin = (n: number): Vec3 => p3(gpioPins[n - 1]!, TOP + 2.5) as Vec3;
/** Console header: 0 = GND, 1 = TX, 2 = RX. */
export const linuxUart = (i: number): Vec3 => p3(UART[i]!, TOP + 2.5) as Vec3;

export const meta: PartMeta = {
  id: 'linux-board',
  label: 'Placa Linux (computador de placa única)',
  category: 'placas',
  summary:
    'Placa de 85 × 56 mm com processador ARM de aplicação, DRAM, eMMC, PMIC, Wi-Fi, microSD, 40 pinos de GPIO, console serial, USB e Ethernet.',
  defaults: { power: true, activity: false, heatsink: false, card: true },
  controls: {
    power: { kind: 'toggle', label: 'Alimentada' },
    activity: { kind: 'toggle', label: 'LED de atividade aceso' },
    heatsink: { kind: 'toggle', label: 'Dissipador no processador' },
    card: { kind: 'toggle', label: 'Cartão microSD no slot' },
  },
  annotations: (props) => [
    {
      at: [0, 0, 0],
      anchor: 'lx-soc',
      text: 'Processador de aplicação: núcleos ARM, GPU e periféricos',
    },
    { at: [0, 0, 0], anchor: 'lx-dram', text: 'DRAM: a memória onde o kernel roda' },
    { at: [0, 0, 0], anchor: 'lx-emmc', text: 'eMMC: a "SSD" soldada, com o sistema' },
    { at: [0, 0, 0], anchor: 'lx-pmic', text: 'PMIC: gera as várias tensões na ordem certa' },
    {
      at: [0, 0, 0],
      anchor: 'lx-sd',
      text: props.card ? 'microSD: outra opção de boot' : 'Slot de microSD vazio',
    },
    { at: [0, 0, 0], anchor: 'lx-uart', text: 'Console serial (3,3 V): onde você vê o boot' },
    { at: [0, 0, 0], anchor: 'lx-gpio', text: 'GPIO, I2C, SPI e UART em 40 pinos de 3,3 V' },
    { at: [0, 0, 0], anchor: 'lx-wifi', text: 'Wi-Fi e Bluetooth sob a blindagem' },
    { at: [0, 0, 0], anchor: 'lx-eth', text: 'Ethernet com os transformadores dentro do conector' },
    { at: [0, 0, 0], anchor: 'lx-boot', text: 'BOOT: força a ROM a procurar outra mídia' },
    { at: [0, 0, 0], anchor: 'lx-usbc', text: 'Entrada de 5 V pelo USB-C' },
  ],
  explode: true,
  describe: (p) =>
    [
      'Computador de placa única de 85 × 56 mm, verde, apoiado em espaçadores.',
      `No centro, o processador de aplicação${p.heatsink ? ' coberto por um dissipador de alumínio' : ''}, com a memória DRAM ao lado, a eMMC à esquerda e o PMIC acima dela.`,
      'Na borda de cima, a barra de 40 pinos de GPIO; embaixo, a entrada USB-C de 5 V, o botão BOOT e a barra de 3 pinos do console serial (GND, TX, RX).',
      `Na borda esquerda, o slot de microSD${p.card ? ' com um cartão' : ', vazio'}; na direita, duas entradas USB-A e o conector Ethernet.`,
      `O LED PWR está ${p.power ? 'aceso' : 'apagado'} e o ACT ${p.power && p.activity ? 'aceso' : 'apagado'}.`,
    ].join(' '),
  view: [0.62, 0.85, 0.8],
  animated: false,
};

function ChipLabel({
  w,
  d,
  y,
  lines,
  id,
  ink = '#9a9ea3',
}: {
  w: number;
  d: number;
  y: number;
  lines: string[];
  id: string;
  ink?: string;
}) {
  const map = useCanvasTexture(
    (ctx, cw, ch) => {
      ctx.fillStyle = ink;
      lines.forEach((l, i) =>
        fitText(
          ctx,
          l,
          cw / 2,
          ch * ((i + 1) / (lines.length + 1)),
          cw * 0.85,
          ch / (lines.length + 1.5),
          {
            family: i === 0 ? FONT_SANS : FONT_MONO,
            weight: i === 0 ? 600 : 500,
          },
        ),
      );
    },
    `${id}-${lines.join('|')}`,
    { width: 256, height: 256, fonts: [`600 40px ${FONT_SANS}`] },
  );
  return (
    <mesh position={[0, y + 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]} userData={{ noShadow: true }}>
      <planeGeometry args={[w * 0.9, d * 0.9]} />
      <meshBasicMaterial map={map} transparent />
    </mesh>
  );
}

export default function LinuxBoard(props: LinuxBoardProps) {
  const p = { ...meta.defaults, ...props };
  const power = Boolean(p.power);
  const act = power && Boolean(p.activity);

  const chips = useDisposable(
    () =>
      mergeAll([
        box(DRAM.w, DRAM.h, DRAM.d, ...(p3(DRAM.at) as [number, number, number])),
        box(EMMC.w, EMMC.h, EMMC.d, ...(p3(EMMC.at) as [number, number, number])),
        box(PMIC.s, PMIC.h, PMIC.s, ...(p3(PMIC.at) as [number, number, number])),
      ]),
    [],
  );
  const shield = useDisposable(() => roundedBox(WIFI.w, WIFI.h, WIFI.d, 0.3, 0.1), []);
  const coil = useDisposable(() => roundedBox(3.2, 1.8, 3.2, 0.5, 0.15), []);
  const sdSlot = useDisposable(() => {
    const [x, y, z] = p3(SD.at);
    return mergeAll([
      box(SD.w, 0.2, SD.d, x, y + SD.h - 0.2, z),
      box(SD.w, SD.h, 0.25, x, y, z - SD.d / 2 + 0.12),
      box(SD.w, SD.h, 0.25, x, y, z + SD.d / 2 - 0.12),
      box(0.25, SD.h, SD.d, x + SD.w / 2 - 0.12, y, z),
      // Stamped ribs and the solder tabs.
      ...[-3, 3].map((k) => box(6, 0.12, 0.8, x, y + SD.h, z + k)),
      ...[-1, 1].map((k) => box(1.6, 0.25, 1, x + 2, y, z + k * (SD.d / 2 + 0.4))),
    ]);
  }, []);
  const rj = p3(RJ45.at);
  const header = useDisposable(() => {
    // One moulded cell per pin, with the notch between neighbours.
    return mergeAll(
      [...gpioPins, ...UART].map((q) => {
        const [x, , z] = p3(q);
        return roundedBox(PITCH, 2.5, PITCH, 0.45, 0.05).translate(x, TOP, z);
      }),
    );
  }, []);
  const pins = useDisposable(
    () =>
      mergeAll(
        [...gpioPins, ...UART].map((q) => {
          const [x, , z] = p3(q);
          return box(0.64, 2.5 + 6 + BOARD.thickness + 1.5, 0.64, x, Y0 - 1.5, z);
        }),
      ),
    [],
  );
  const standoffs = useDisposable(
    () =>
      mergeAll(
        (LAYOUT.holes ?? []).map((h) => {
          const [x, , z] = p3(h.at, 0);
          return new CylinderGeometry(2.5, 2.5, Y0, 6).translate(x, Y0 / 2, z);
        }),
      ),
    [],
  );
  const [bx, , bz] = p3(BOOT);
  const soc = p3(SOC.at);

  return (
    <group>
      <mesh geometry={standoffs}>
        <Material preset="brass" />
      </mesh>
      <group position={[0, Y0, 0]}>
        <PrintedCircuitBoard layout={LAYOUT} />
      </group>
      <SmdParts board={BOARD} parts={SMD} y={TOP} />

      {/* Processor, with its marking, and the optional heatsink. */}
      <group position={soc}>
        <mesh position={[0, 0.2, 0]}>
          <boxGeometry args={[SOC.s + 1, 0.4, SOC.s + 1]} />
          <Material color="#2d5a3a" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.4 + SOC.h / 2, 0]}>
          <boxGeometry args={[SOC.s, SOC.h, SOC.s]} />
          <Material preset="epoxyBlack" />
        </mesh>
        <ChipLabel
          w={SOC.s}
          d={SOC.s}
          y={0.4 + SOC.h}
          lines={['ARM 4×A55', 'SOC-1.8G', '2651']}
          id="soc"
        />
        {p.heatsink && (
          <Explode offset={[0, 12, 0]}>
            <group position={[0, 0.4 + SOC.h, 0]}>
              <mesh position={[0, 0.75, 0]}>
                <boxGeometry args={[SOC.s, 1.5, SOC.s]} />
                <Material preset="aluminum" color="#3a3d41" />
              </mesh>
              {Array.from({ length: 6 }, (_, i) => (
                <mesh key={i} position={[-SOC.s / 2 + 1 + i * 2.4, 1.5 + 2.5, 0]}>
                  <boxGeometry args={[1, 5, SOC.s]} />
                  <Material preset="aluminum" color="#3a3d41" />
                </mesh>
              ))}
            </group>
          </Explode>
        )}
        <Anchor name="lx-soc" position={[0, 0.4 + SOC.h + (p.heatsink ? 6.5 : 0.2), 0]} />
      </group>

      <mesh geometry={chips}>
        <Material preset="epoxyBlack" />
      </mesh>
      <group position={p3(DRAM.at)}>
        <ChipLabel w={DRAM.w} d={DRAM.d} y={DRAM.h} lines={['LPDDR4', '512 MB']} id="dram" />
        <Anchor name="lx-dram" position={[0, DRAM.h + 0.2, 0]} />
      </group>
      <group position={p3(EMMC.at)}>
        <ChipLabel w={EMMC.w} d={EMMC.d} y={EMMC.h} lines={['eMMC', '4 GB']} id="emmc" />
        <Anchor name="lx-emmc" position={[0, EMMC.h + 0.2, 0]} />
      </group>
      <Anchor name="lx-pmic" position={p3(PMIC.at, TOP + PMIC.h + 0.2)} />

      <mesh geometry={shield} position={p3(WIFI.at)}>
        <Material color="#c3c7cb" metalness={0.86} roughness={0.34} grain={0} />
      </mesh>
      <group position={p3(WIFI.at)}>
        <ChipLabel
          w={WIFI.w}
          d={WIFI.d}
          y={WIFI.h}
          lines={['Wi-Fi 5', 'BT 5.2']}
          id="wifi"
          ink="#3c4046"
        />
      </group>
      <Anchor name="lx-wifi" position={p3(WIFI.at, TOP + WIFI.h + 0.2)} />

      <mesh geometry={sdSlot}>
        <Material color="#c3c7cb" metalness={0.86} roughness={0.34} grain={0} />
      </mesh>
      {USBA.map((u) => (
        <group
          key={u.at.join()}
          position={p3([BOARD.width + 1.2, u.at[1]])}
          rotation={[0, Math.PI / 2, 0]}
        >
          <UsbAJack color="#1d4fb0" />
        </group>
      ))}
      <group position={[BOARD.width / 2 + 1.2, rj[1], rj[2]]} rotation={[0, Math.PI / 2, 0]}>
        <Rj45Jack link={power ? 1 : 0} traffic={act ? 1 : 0} />
      </group>
      <Anchor name="lx-eth" position={[rj[0] + 4, rj[1] + RJ45.h, rj[2]]} />
      <group position={p3(USBC.at)}>
        <UsbCReceptacle />
      </group>
      <group position={[0, TOP, 0]}>
        <ChipParts items={CHIPS} />
      </group>
      {INDUCTORS.map((q) => (
        <group key={q.join()} position={p3(q)}>
          <mesh geometry={coil}>
            <Material color="#4a4d52" roughness={0.75} />
          </mesh>
        </group>
      ))}
      <group position={p3([54, 46])}>
        <CrystalHc49 label="25.000" />
      </group>
      <Anchor name="lx-usbc" position={p3(USBC.at, TOP + USBC.h)} />

      {/* microSD card sticking out of the slot. */}
      {p.card && (
        <Explode offset={[-14, 0, 0]}>
          <mesh position={[p3(SD.at)[0] - 3, TOP + 0.5, p3(SD.at)[2]]}>
            <boxGeometry args={[15, 0.8, 11]} />
            <Material preset="absBlack" color="#25272b" />
          </mesh>
        </Explode>
      )}
      <Anchor name="lx-sd" position={p3(SD.at, TOP + SD.h + 0.2)} />

      <mesh geometry={header}>
        <Material preset="pbtBlack" />
      </mesh>
      <mesh geometry={pins}>
        <Material preset="gold" />
      </mesh>
      <Anchor name="lx-gpio" position={p3([GPIO0[0] + 25, GPIO0[1] + 1.2], TOP + 8.5)} />
      <Anchor name="lx-uart" position={p3([UART[1]![0], UART[1]![1]], TOP + 8.5)} />

      <group position={[bx, TOP, bz]} scale={0.72}>
        <SmdButton />
      </group>
      <Anchor name="lx-boot" position={[bx, TOP + 2, bz]} />

      {/* Chip LEDs. */}
      {(
        [
          ['pwr', '#ff3b30', power],
          ['act', '#3fd07a', act],
        ] as const
      ).map(([k, c, on]) => {
        const [x, , z] = p3(LEDS[k]);
        return (
          <group key={k} position={[x, TOP, z]}>
            <SmdLed light={c} lens={k === 'pwr' ? '#7c302c' : '#3a7a4a'} brightness={on ? 1 : 0} />
            {on && (
              <GlowSprite position={[0, SMD_LED_TOP + 0.3, 0]} color={c} size={7} intensity={0.8} />
            )}
          </group>
        );
      })}
    </group>
  );
}
