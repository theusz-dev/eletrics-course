/**
 * A battery temperature and humidity sensor as a product (module 43): the
 * 100 × 62 × 30 mm ABS case with a vented window for the sensor, the board
 * with the Wi-Fi module at the edge (antenna clear of copper and metal), the
 * low quiescent current regulator, and the cells. The exploded view lifts the
 * lid and the board off the base. The antenna only radiates while the node
 * transmits, a fraction of a second per reading.
 */
import { useMemo } from 'react';
import { DoubleSide, Path, Shape, ExtrudeGeometry } from 'three';
import { Anchor, Explode } from '../core/view';
import { emission, GlowSprite } from '../fx/glow';
import { Material } from '../materials/Material';
import type { PcbLayout, Point } from '../pcb/layout';
import { PrintedCircuitBoard } from '../pcb/PrintedCircuitBoard';
import { useDisposable, Wire } from '../shapes/Wire';
import type { PartMeta, PartProps, Vec3 } from '../types';
import { Tag } from './_lesson-scene-kit';
import {
  ChipParts,
  SmdElectrolytic,
  SmdLed,
  Sot23,
  WIFI,
  WifiModule,
  wifiPads,
} from './_mcu-parts';
import BatteryAa from './battery-aa';
import LiIonCell from './li-ion-cell';

export type IotBattery = 'aa' | '18650' | 'cr2032';
export type IotState = 'dormindo' | 'medindo' | 'transmitindo';

export interface IotNodeProps {
  state?: IotState;
  battery?: IotBattery;
  /** Without the lid, to see the board and the cells. */
  open?: boolean;
}

const L = 100;
const D = 62;
const WALL = 2;
const BASE_H = 17;
const LID_H = 12;
const CORNER = 7;
const BOARD = { w: 92, h: 25, t: 1.6 };
const BOARD_AT: Vec3 = [0, 9, -15.5];
const CELL_Z = 13;

const LAYOUT: PcbLayout = (() => {
  const wx = BOARD.w - WIFI.L / 2 + 1;
  const pads = wifiPads().map((p) => ({
    at: [wx + p.x, BOARD.h / 2 + p.z] as Point,
    size: (p.side === 'w' ? [1.6, 0.8] : [0.8, 1.6]) as Point,
    shape: 'rect' as const,
  }));
  const line = (points: Point[], width = 0.3) => ({ points, width });
  return {
    width: BOARD.w,
    height: BOARD.h,
    thickness: BOARD.t,
    corner: 2,
    copper: 'both',
    mask: 'verde',
    finish: 'enig',
    pads: [
      ...pads,
      { at: [4.5, 9], size: 2.6, drill: 1.2, net: '+' },
      { at: [4.5, 16], size: 2.6, drill: 1.2, shape: 'square' },
      ...[0, 1, 2, 3].map((i) => ({
        at: [33 + i * 2.54, 21.6] as Point,
        size: 1.6,
        drill: 0.9,
      })),
    ],
    traces: [
      line(
        [
          [4.5, 9],
          [8, 5.5],
          [19, 5.5],
        ],
        1,
      ),
      line(
        [
          [22, 5.5],
          [30, 5.5],
          [32, 4],
          [64, 4],
          [66.5, 6.5],
        ],
        0.8,
      ),
      line([
        [36, 12],
        [44, 12],
        [47, 15],
        [58, 15],
        [62, 12],
        [66, 12],
      ]),
      line([
        [36, 13],
        [43.6, 13],
        [46.6, 16],
        [58.4, 16],
        [61, 13.3],
        [66, 13.3],
      ]),
      line([
        [33, 21.6],
        [33, 19],
        [36, 18.6],
        [59, 18.6],
        [66, 18.4],
      ]),
    ],
    vias: [{ at: [28, 9] }, { at: [50, 8] }, { at: [57, 21] }, { at: [14, 18] }, { at: [26, 20] }],
    holes: [
      { at: [10.5, 21.5], drill: 2.7 },
      { at: [52, 21.8], drill: 2.7 },
    ],
    silk: [
      { kind: 'text', at: [7.4, 9.4], text: '+', size: 2 },
      { kind: 'text', at: [7.4, 16.4], text: '−', size: 2 },
      { kind: 'text', at: [49, 6.6], text: 'SENSOR IoT  rev B', size: 1.5 },
      { kind: 'text', at: [37, 19.4], text: 'GND TX RX 3V3', size: 0.85 },
      { kind: 'text', at: [20.5, 10.6], text: 'LDO 1 µA', size: 1 },
      { kind: 'rect', at: [32.5, 12.5], size: [6, 6], width: 0.15 },
    ],
  };
})();

const SENSOR: Point = [32.5, 12.5];
const LED: Point = [22, 15.5];
const onBoard = ([x, y]: Point, h = 0): Vec3 => [
  BOARD_AT[0] + x - BOARD.w / 2,
  BOARD_AT[1] + BOARD.t + h,
  BOARD_AT[2] + y - BOARD.h / 2,
];

const resolve = (props: PartProps) => {
  const p = { ...meta.defaults, ...props };
  return {
    state: (p.state === 'medindo' || p.state === 'transmitindo' ? p.state : 'dormindo') as IotState,
    battery: (p.battery === '18650' || p.battery === 'cr2032' ? p.battery : 'aa') as IotBattery,
    open: p.open === true,
  };
};

const BATTERY_TEXT: Record<IotBattery, string> = {
  aa: 'Duas pilhas AA em série: 3 V',
  '18650': 'Célula 18650 de íon-lítio: 3,6 V',
  cr2032: 'Bateria de moeda: não aguenta os picos do Wi-Fi',
};

export const meta: PartMeta = {
  id: 'iot-node',
  label: 'Sensor IoT a bateria',
  category: 'placas',
  summary:
    'Um sensor de temperatura e umidade com Wi-Fi por dentro: caixa ventilada, placa com a antena na borda e as pilhas que precisam durar anos.',
  defaults: { state: 'transmitindo', battery: 'aa', open: true },
  controls: {
    state: {
      kind: 'select',
      label: 'O que ele faz',
      options: [
        { value: 'dormindo', label: 'Dorme (sono profundo)' },
        { value: 'medindo', label: 'Mede' },
        { value: 'transmitindo', label: 'Transmite por Wi-Fi' },
      ],
    },
    battery: {
      kind: 'select',
      label: 'Bateria',
      options: [
        { value: 'aa', label: 'Duas pilhas AA' },
        { value: '18650', label: 'Célula 18650' },
        { value: 'cr2032', label: 'Moeda CR2032' },
      ],
    },
    open: { kind: 'toggle', label: 'Sem a tampa' },
  },
  annotations: (props) => {
    const p = resolve(props);
    const inside = [
      {
        at: [0, 0, 0] as Vec3,
        anchor: 'in-ant',
        text: 'Antena na borda, longe de cobre e das pilhas',
      },
      { at: [0, 0, 0] as Vec3, anchor: 'in-wifi', text: 'Módulo Wi-Fi com o processador' },
      { at: [0, 0, 0] as Vec3, anchor: 'in-sensor', text: 'Sensor afastado do calor do módulo' },
      { at: [0, 0, 0] as Vec3, anchor: 'in-ldo', text: 'Regulador de baixa corrente quiescente' },
      { at: [0, 0, 0] as Vec3, anchor: 'in-cell', text: BATTERY_TEXT[p.battery] },
    ];
    return p.open
      ? inside
      : [
          {
            at: [0, 0, 0] as Vec3,
            anchor: 'in-vent',
            text: 'Aberturas: o ar da sala chega ao sensor',
          },
          ...inside.map((a) => ({ ...a, exploded: true })),
        ];
  },
  describe: (props) => {
    const p = resolve(props);
    return `Caixa plástica de 10 por 6 centímetros ${p.open ? 'sem a tampa, com a placa do módulo Wi-Fi atrás e a alimentação na frente' : 'fechada, com aberturas para o ar'}. Alimentação: ${BATTERY_TEXT[p.battery]}. ${
      p.state === 'dormindo'
        ? 'O sensor dorme, com tudo apagado.'
        : p.state === 'medindo'
          ? 'O sensor mede, com o rádio desligado.'
          : 'O módulo transmite: a antena irradia e o LED pisca.'
    }`;
  },
  view: [0.35, 0.95, 0.95],
  stage: { margin: 0.88 },
};

export default function IotNode(props: IotNodeProps) {
  const p = resolve(props as PartProps);
  return (
    <group>
      <Base />
      <Explode offset={[0, 26, 0]}>
        <Electronics state={p.state} />
      </Explode>
      <Explode offset={[0, 8, 34]}>
        <Cells battery={p.battery} />
      </Explode>
      {!p.open && (
        <Explode offset={[0, 62, 0]} delay={0.1}>
          <Lid state={p.state} />
        </Explode>
      )}
      {p.open && (
        <group position={[16, 0, 78]} rotation={[Math.PI, 0.35, 0]}>
          <group position={[0, -(BASE_H + LID_H), 0]}>
            <Lid state="dormindo" />
          </group>
        </group>
      )}
    </group>
  );
}

function roundedRect(w: number, d: number, r: number, into: Shape | Path) {
  const x = w / 2;
  const y = d / 2;
  into.moveTo(-x + r, -y);
  into.lineTo(x - r, -y);
  into.absarc(x - r, -y + r, r, -Math.PI / 2, 0, false);
  into.lineTo(x, y - r);
  into.absarc(x - r, y - r, r, 0, Math.PI / 2, false);
  into.lineTo(-x + r, y);
  into.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false);
  into.lineTo(-x, -y + r);
  into.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false);
}

/** Wall ring from y = 0 to `h`. */
function ring(h: number, inset = 0) {
  const shape = new Shape();
  roundedRect(L - inset * 2, D - inset * 2, CORNER - inset, shape);
  const inner = new Path();
  roundedRect(L - (WALL + inset) * 2, D - (WALL + inset) * 2, CORNER - WALL - inset, inner);
  shape.holes.push(inner);
  return new ExtrudeGeometry(shape, { depth: h, bevelEnabled: false, curveSegments: 20 }).rotateX(
    -Math.PI / 2,
  );
}

function Plastic({ color = '#cfcdc6' }: { color?: string }) {
  return (
    <Material preset="absWhite" color={color} roughness={0.55} grain={0.02} side={DoubleSide} />
  );
}

function Base() {
  const wall = useDisposable(() => ring(BASE_H - 2), []);
  const floor = useDisposable(() => {
    const s = new Shape();
    roundedRect(L - 1.6, D - 1.6, CORNER - 0.8, s);
    return new ExtrudeGeometry(s, {
      depth: 0.9,
      bevelEnabled: true,
      bevelSize: 0.8,
      bevelThickness: 0.8,
      bevelSegments: 4,
      curveSegments: 20,
    })
      .rotateX(-Math.PI / 2)
      .translate(0, 0.8, 0);
  }, []);
  const lip = useDisposable(() => ring(2.4, 1), []);
  return (
    <group>
      <mesh geometry={floor}>
        <Plastic />
      </mesh>
      <mesh geometry={wall} position={[0, 2, 0]}>
        <Plastic />
      </mesh>
      <mesh geometry={lip} position={[0, BASE_H - 0.6, 0]}>
        <Plastic color="#bcbab3" />
      </mesh>
      {/* Screw posts under the board and the rib between the board and the cells. */}
      {[
        [10.5, 21.5],
        [52, 21.8],
      ].map(([x, y]) => {
        const [px, , pz] = onBoard([x!, y!]);
        return (
          <mesh key={x} position={[px, 5.4, pz]}>
            <cylinderGeometry args={[2.8, 3.1, 7.2, 28]} />
            <Plastic color="#bcbab3" />
          </mesh>
        );
      })}
      <mesh position={[0, 5, -1.6]}>
        <boxGeometry args={[L - WALL * 2, 7, 1.4]} />
        <Plastic color="#c2c0b9" />
      </mesh>
    </group>
  );
}

const SLOTS = 7;

function Lid({ state }: { state: IotState }) {
  const wall = useDisposable(() => ring(LID_H - 3), []);
  const top = useDisposable(() => {
    const s = new Shape();
    roundedRect(L - 2, D - 2, CORNER - 1, s);
    for (let i = 0; i < SLOTS; i++) {
      // Window over the sensor.
      const x = onBoard(SENSOR)[0] + (i - (SLOTS - 1) / 2) * 3.9;
      const y = -onBoard(SENSOR)[2];
      const slot = new Path();
      slot.moveTo(x - 1.6, y - 7);
      slot.absarc(x, y - 7, 1.6, Math.PI, 0, false);
      slot.lineTo(x + 1.6, y + 7);
      slot.absarc(x, y + 7, 1.6, 0, Math.PI, false);
      slot.lineTo(x - 1.6, y - 7);
      s.holes.push(slot);
    }
    return new ExtrudeGeometry(s, {
      depth: 1,
      bevelEnabled: true,
      bevelSize: 1,
      bevelThickness: 1.5,
      bevelSegments: 6,
      curveSegments: 20,
    }).rotateX(-Math.PI / 2);
  }, []);
  const light = emission('#35ff8a', state === 'transmitindo' ? 1 : 0, 3);
  const ledX = onBoard(LED)[0];
  return (
    <group position={[0, BASE_H + 0.15, 0]}>
      <mesh geometry={wall}>
        <Plastic />
      </mesh>
      <mesh geometry={top} position={[0, LID_H - 2.6, 0]}>
        <Plastic />
      </mesh>
      <mesh position={[ledX, LID_H + 0.02, 8]}>
        <cylinderGeometry args={[1.3, 1.3, 0.3, 28]} />
        <Material
          color={state === 'transmitindo' ? '#b6ffd6' : '#b9c4bd'}
          roughness={0.3}
          {...light}
        />
      </mesh>
      <Tag
        text="TEMPERATURA · UMIDADE"
        width={38}
        height={4}
        position={[16, LID_H - 0.06, 19]}
        rotation={[-Math.PI / 2, 0, 0]}
        color="#6b6e73"
      />
      <Anchor name="in-vent" position={[onBoard(SENSOR)[0], LID_H, onBoard(SENSOR)[2]]} />
    </group>
  );
}

function Electronics({ state }: { state: IotState }) {
  const on = state === 'transmitindo';
  const wifi: Vec3 = [
    BOARD_AT[0] + BOARD.w / 2 - WIFI.L / 2 + 1,
    BOARD_AT[1] + BOARD.t,
    BOARD_AT[2],
  ];
  const sensor = onBoard(SENSOR);
  return (
    <group>
      <group position={BOARD_AT}>
        <PrintedCircuitBoard layout={LAYOUT} />
      </group>
      <group position={wifi}>
        <WifiModule />
        <Anchor name="in-wifi" position={[-3, 4, 0]} />
        <Anchor name="in-ant" position={[10.5, 2, -4]} />
      </group>
      <group position={sensor}>
        <mesh position={[0, 0.45, 0]}>
          <boxGeometry args={[2.5, 0.9, 2.5]} />
          <Material preset="epoxyBlack" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.91, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.4, 0.75, 36]} />
          <Material preset="gold" />
        </mesh>
        <Anchor name="in-sensor" position={[0, 1.5, 0]} />
      </group>
      <group position={onBoard([20.5, 5.5])}>
        <Sot23 lines={['1U0']} />
        <Anchor name="in-ldo" position={[0, 2, 0]} />
      </group>
      <group position={onBoard([14, 13])}>
        <SmdElectrolytic label="220" volts="6V3" />
      </group>
      <group position={onBoard([0, 0])}>
        <ChipParts
          items={[
            { at: [26.5, 5.6], size: '0805', kind: 'c' },
            { at: [37.5, 9.6], rot: 90, size: '0603', kind: 'c' },
            { at: [41, 9.6], rot: 90, size: '0603', kind: 'r' },
            { at: [43.6, 9.6], rot: 90, size: '0603', kind: 'r' },
            { at: [25.8, 15.5], size: '0603', kind: 'r' },
            { at: [62.5, 6.8], rot: 90, size: '0805', kind: 'c' },
            { at: [62.5, 19.6], rot: 90, size: '0603', kind: 'r' },
          ]}
        />
      </group>
      <group position={onBoard(LED)}>
        <SmdLed light="#35ff8a" lens="#4a7a5c" brightness={on ? 1 : 0} />
        <GlowSprite color="#35ff8a" intensity={on ? 0.8 : 0} size={7} position={[0, 1.1, 0]} />
      </group>
      {[
        [10.5, 21.5],
        [52, 21.8],
      ].map(([x, y]) => (
        <mesh key={x} position={onBoard([x!, y!], 0.8)}>
          <cylinderGeometry args={[2, 2.4, 1.6, 28]} />
          <Material preset="nickel" />
        </mesh>
      ))}
      {on && <Waves at={[wifi[0] + 10.5, wifi[1] + 2, wifi[2]]} />}
    </group>
  );
}

/** Arcs leaving the antenna: a drawing of the transmission, not something the eye would see. */
function Waves({ at }: { at: Vec3 }) {
  return (
    <group position={at} rotation={[0, 0, -Math.PI / 4]}>
      {[7, 12, 17].map((r, i) => (
        <mesh key={r} rotation={[0, 0, Math.PI / 5]} userData={{ noShadow: true }}>
          <torusGeometry args={[r, 0.42, 10, 40, Math.PI * 0.6]} />
          <Material
            color="#39b7ff"
            transparent
            opacity={0.85 - i * 0.22}
            emissive="#39b7ff"
            emissiveIntensity={0.9}
          />
        </mesh>
      ))}
    </group>
  );
}

function Cells({ battery }: { battery: IotBattery }) {
  const leads = useMemo(() => {
    const plus = onBoard([4.5, 9], 0.5);
    const minus = onBoard([4.5, 16], 0.5);
    const x = { aa: 29.2, '18650': 36.2, cr2032: 12 }[battery];
    return [
      { from: [-x, 11, CELL_Z - 5] as Vec3, to: plus, color: '#c8231b' },
      { from: [-x, 9, CELL_Z + 4] as Vec3, to: minus, color: '#1d1d1f' },
    ];
  }, [battery]);
  return (
    <group>
      {battery === 'aa' && (
        <>
          {/* Opposite directions: the spring of one touches the nub of the other. */}
          <group position={[0, 2.4, CELL_Z - 7.4]}>
            <BatteryAa size="AA" />
          </group>
          <group position={[0, 2.4, CELL_Z + 7.6]} rotation={[0, Math.PI, 0]}>
            <BatteryAa size="AA" />
          </group>
          <Holder half={26.6} z={[-7.4, 7.6]} r={7.25} />
        </>
      )}
      {battery === '18650' && (
        <group position={[0, 2.4, CELL_Z]}>
          <LiIonCell format="18650" />
          <group position={[0, -2.4, -CELL_Z]}>
            <Holder half={33.6} z={[0]} r={9.15} />
          </group>
        </group>
      )}
      {battery === 'cr2032' && <CoinCell />}
      <Anchor name="in-cell" position={[0, 19, CELL_Z]} />
      {leads.map((l) => (
        <Wire
          key={l.color}
          points={[
            l.from,
            [l.from[0] - 5, l.from[1] + 2, l.from[2] - 2],
            [l.to[0], l.to[1] + 6, l.to[2] + 3],
            l.to,
          ]}
          radius={0.7}
          smooth
          material={{ preset: 'pvc', color: l.color }}
        />
      ))}
    </group>
  );
}

/** End plates of the holder, with the contact leaves. */
function Holder({ half, z, r }: { half: number; z: number[]; r: number }) {
  const depth = z.length * r * 2 + 0.6;
  return (
    <group position={[0, 2.4, CELL_Z]}>
      {[-1, 1].map((side) => (
        <group key={side} position={[side * (half + 0.9), 0, 0]}>
          <mesh position={[side * 0.9, r * 0.8, 0]}>
            <boxGeometry args={[1.6, r * 1.6, depth]} />
            <Material preset="absBlack" />
          </mesh>
          {z.map((c) => (
            <mesh key={c} position={[-side * 0.1, r, c]}>
              <boxGeometry args={[0.4, r * 0.9, r]} />
              <Material preset="nickel" />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

function CoinCell() {
  return (
    <group position={[0, 2.4, CELL_Z]}>
      <mesh position={[0, 1.4, 0]}>
        <cylinderGeometry args={[12.6, 12.6, 2.8, 56, 1, true]} />
        <Material preset="absBlack" side={DoubleSide} />
      </mesh>
      <mesh position={[0, 2.2, 0]}>
        <cylinderGeometry args={[9.6, 10, 3.2, 72]} />
        <Material preset="steel" roughness={0.3} />
      </mesh>
      <Tag
        text="CR2032 3 V +"
        width={14}
        height={3}
        position={[0, 3.85, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        color="#55585c"
      />
      <mesh position={[0, 4.1, 0]}>
        <boxGeometry args={[5, 0.4, 25]} />
        <Material preset="nickel" />
      </mesh>
    </group>
  );
}
