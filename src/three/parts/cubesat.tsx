/**
 * 3U CubeSat, standing on its long axis: 100 × 100 × 340,5 mm, the size of
 * the CubeSat standard, with the four aluminium rails that slide in the
 * launcher, triple-junction solar cells (about 40 × 69 mm, typical of
 * space cells) on the four long faces, four deployable panels hinged at the
 * bottom end, and four tape-measure antennas of a quarter wave at 437 MHz
 * (about 17 cm) on the top end. Inside, the usual stack of boards: camera
 * looking down at the Earth, battery board with four cylindrical lithium
 * cells, power board (EPS), on-board computer and radio. Typical layout; no
 * maker's model.
 */
import type { ReactNode } from 'react';
import { formatNumber } from '../core/format';
import { Anchor, Explode } from '../core/view';
import { Material } from '../materials/Material';
import type { PartMeta, PartProps } from '../types';

export interface CubesatProps {
  /** Deployable solar panels open (true) or folded against the body. */
  deployed?: boolean;
  /** Tape antennas unrolled. */
  antennas?: boolean;
}

const SIDE = 100;
const LENGTH = 340.5;
const RAIL = 8.5;
const PANEL = { w: SIDE - 2 * RAIL, l: 320, t: 1.6 };
const CELL = { w: 69, l: 40, gap: 4, count: 7 };
const WING = { l: 304, w: PANEL.w, t: 1.6 };
const ANTENNA = { l: 170, w: 5, t: 0.6 };

const CELL_MATERIAL = {
  color: '#1b2350',
  metalness: 0.45,
  roughness: 0.18,
  clearcoat: 1,
  clearcoatRoughness: 0.05,
} as const;

const resolve = (props: PartProps) => {
  const p = { ...meta.defaults, ...props };
  return { deployed: p.deployed !== false, antennas: p.antennas !== false };
};

/** Seven cells in a row along local X, facing local +Y. */
function CellRow({ y }: { y: number }) {
  const start = -((CELL.count - 1) * (CELL.l + CELL.gap)) / 2;
  return (
    <>
      {Array.from({ length: CELL.count }, (_, k) => (
        <mesh key={k} position={[start + k * (CELL.l + CELL.gap), y, 0]}>
          <boxGeometry args={[CELL.l, 0.5, CELL.w]} />
          <Material {...CELL_MATERIAL} />
        </mesh>
      ))}
    </>
  );
}

/** One long face: the panel with its cells and the deployable wing hinged at the bottom. */
function Face({ k, deployed }: { k: number; deployed: boolean }) {
  const x = SIDE / 2 - PANEL.t / 2;
  return (
    <group rotation={[0, (k * Math.PI) / 2, 0]}>
      <Explode offset={[90, 0, 0]} delay={0.1 * k}>
        {/* Body panel: the row of cells runs along Y, so the row is turned upright. */}
        <group position={[x, LENGTH / 2, 0]} rotation={[0, 0, -Math.PI / 2]}>
          <mesh>
            <boxGeometry args={[PANEL.l, PANEL.t, PANEL.w]} />
            <Material preset="solderMask" />
          </mesh>
          <CellRow y={PANEL.t / 2 + 0.25} />
        </group>
        {/* Wing: hinge at the bottom of the face; open, it sticks out with its cells up. */}
        <group position={[SIDE / 2 + 3, 12, 0]} rotation={[0, 0, deployed ? 0 : Math.PI / 2]}>
          <mesh position={[WING.l / 2 + 2, 0, 0]}>
            <boxGeometry args={[WING.l, WING.t, WING.w]} />
            <Material preset="solderMask" />
          </mesh>
          <group position={[WING.l / 2 + 2, 0, 0]}>
            <CellRow y={WING.t / 2 + 0.25} />
          </group>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[2.5, 2.5, WING.w, 12]} />
            <Material preset="steel" />
          </mesh>
          {k === 0 && <Anchor name="cs-wing" position={[WING.l * 0.6, 2, WING.w / 2]} />}
        </group>
        {k === 0 && <Anchor name="cs-cells" position={[SIDE / 2 + 1, LENGTH * 0.62, 20]} />}
      </Explode>
    </group>
  );
}

function Board({
  y,
  color = 'solderMask',
  children,
}: {
  y: number;
  color?: 'solderMask' | 'solderMaskBlue';
  children?: ReactNode;
}) {
  return (
    <group position={[0, y, 0]}>
      <mesh>
        <boxGeometry args={[90, 1.6, 90]} />
        <Material preset={color} />
      </mesh>
      {children}
    </group>
  );
}

export const meta: PartMeta = {
  id: 'cubesat',
  label: 'CubeSat 3U',
  category: 'placas',
  summary:
    'Satélite pequeno no padrão CubeSat, de 10 × 10 × 34 cm: trilhos de alumínio, células solares nas faces e nos painéis abertos, antenas de fita métrica e as placas empilhadas por dentro.',
  defaults: { deployed: true, antennas: true },
  controls: {
    deployed: { kind: 'toggle', label: 'Painéis abertos' },
    antennas: { kind: 'toggle', label: 'Antenas abertas' },
  },
  annotations: [
    { at: [0, 0, 0], anchor: 'cs-rail', text: 'Trilho de alumínio: desliza no lançador' },
    { at: [0, 0, 0], anchor: 'cs-cells', text: 'Células de tripla junção, com vidro de proteção' },
    { at: [0, 0, 0], anchor: 'cs-wing', text: 'Painel que abre em órbita: mais área ao sol' },
    { at: [0, 0, 0], anchor: 'cs-antenna', text: 'Antena de fita métrica: ¼ de onda em 437 MHz' },
    { at: [0, 0, 0], anchor: 'cs-switch', text: 'Chave de separação: só liga fora do lançador' },
    { at: [0, 0, 0], anchor: 'cs-camera', text: 'Câmera, apontada para a Terra', exploded: true },
    {
      at: [0, 0, 0],
      anchor: 'cs-battery',
      text: 'Bateria: quatro células de lítio',
      exploded: true,
    },
    { at: [0, 0, 0], anchor: 'cs-eps', text: 'Placa de energia (EPS)', exploded: true },
    { at: [0, 0, 0], anchor: 'cs-obc', text: 'Computador de bordo', exploded: true },
    { at: [0, 0, 0], anchor: 'cs-radio', text: 'Rádio', exploded: true },
  ],
  explode: true,
  describe: (props) => {
    const p = resolve(props);
    return `CubeSat 3U de 10 × 10 × ${formatNumber(LENGTH / 10, 3)} cm, em pé. Quatro trilhos de alumínio nos cantos, sete células solares azul-escuras em cada face comprida${p.deployed ? ', quatro painéis com mais sete células cada, abertos na horizontal no pé do satélite' : ', e os quatro painéis dobrados junto às faces'}${p.antennas ? ', e quatro antenas de fita métrica abertas em cruz no topo' : ''}. Por dentro, de baixo para cima: câmera, bateria, placa de energia, computador de bordo e rádio.`;
  },
  view: [0.9, 0.55, 1],
  ground: 'nenhum',
};

export default function Cubesat(props: CubesatProps) {
  const p = resolve(props as PartProps);
  const h = SIDE / 2 - RAIL / 2;
  return (
    <group>
      {/* Rails, with the separation switches at the bottom feet. */}
      {[
        [h, h],
        [-h, h],
        [h, -h],
        [-h, -h],
      ].map(([x, z], i) => (
        <group key={i}>
          <mesh position={[x!, LENGTH / 2, z!]}>
            <boxGeometry args={[RAIL, LENGTH, RAIL]} />
            <Material preset="brushedAluminum" />
          </mesh>
          <mesh position={[x!, -2, z!]}>
            <cylinderGeometry args={[2.5, 2.5, 4, 12]} />
            <Material preset="steel" />
          </mesh>
        </group>
      ))}
      <Anchor name="cs-rail" position={[h + RAIL / 2, LENGTH * 0.8, h + RAIL / 2]} />
      <Anchor name="cs-switch" position={[h, -4, h]} />
      {[0, 1, 2, 3].map((k) => (
        <Face key={k} k={k} deployed={p.deployed} />
      ))}
      {/* Inside: the stack. */}
      <Explode offset={[0, -60, 0]}>
        <mesh position={[0, 45, 0]}>
          <boxGeometry args={[70, 60, 70]} />
          <Material preset="absBlack" />
        </mesh>
        <mesh position={[0, 8, 0]}>
          <cylinderGeometry args={[14, 16, 14, 32]} />
          <Material preset="absDark" />
        </mesh>
        <mesh position={[0, 0.8, 0]}>
          <cylinderGeometry args={[10, 10, 1, 32]} />
          <Material preset="glass" />
        </mesh>
        <Anchor name="cs-camera" position={[35, 45, 35]} />
      </Explode>
      <Explode offset={[0, -20, 0]}>
        <Board y={95}>
          {[-27, -9, 9, 27].map((z) => (
            <mesh key={z} position={[0, 10, z]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[9, 9, 65, 24]} />
              <Material preset="pbtBlue" />
            </mesh>
          ))}
          <Anchor name="cs-battery" position={[33, 12, 40]} />
        </Board>
      </Explode>
      <Explode offset={[0, 20, 0]}>
        <Board y={140}>
          {[
            [-25, -25],
            [20, -20],
            [-15, 25],
            [25, 22],
          ].map(([x, z], i) => (
            <mesh key={i} position={[x!, 2.5, z!]}>
              <boxGeometry args={[14, 3, 10]} />
              <Material preset="epoxyBlack" />
            </mesh>
          ))}
          <Anchor name="cs-eps" position={[45, 2, 40]} />
        </Board>
      </Explode>
      <Explode offset={[0, 60, 0]}>
        <Board y={180} color="solderMaskBlue">
          <mesh position={[0, 1.8, 0]}>
            <boxGeometry args={[18, 2, 18]} />
            <Material preset="epoxyBlack" />
          </mesh>
          <Anchor name="cs-obc" position={[45, 2, 40]} />
        </Board>
      </Explode>
      <Explode offset={[0, 100, 0]}>
        <Board y={220}>
          <mesh position={[10, 4, 0]}>
            <boxGeometry args={[40, 7, 30]} />
            <Material preset="tin" />
          </mesh>
          <Anchor name="cs-radio" position={[45, 2, 40]} />
        </Board>
      </Explode>
      {/* Top: antenna deployer board and the four tape antennas, in a cross. */}
      <Explode offset={[0, 140, 0]}>
        <mesh position={[0, LENGTH + 1, 0]}>
          <boxGeometry args={[SIDE - 2, 2, SIDE - 2]} />
          <Material preset="absBlack" />
        </mesh>
        {p.antennas &&
          [0, 1, 2, 3].map((k) => (
            <group key={k} rotation={[0, (k * Math.PI) / 2, 0]}>
              <mesh position={[SIDE / 2 + ANTENNA.l / 2 - 10, LENGTH + 2, 0]}>
                <boxGeometry args={[ANTENNA.l, ANTENNA.t, ANTENNA.w]} />
                <Material preset="steel" />
              </mesh>
            </group>
          ))}
        <Anchor
          name="cs-antenna"
          position={p.antennas ? [SIDE / 2 + ANTENNA.l * 0.7, LENGTH + 3, 0] : [0, LENGTH + 3, 0]}
        />
      </Explode>
    </group>
  );
}
