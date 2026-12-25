/**
 * A crystal radio built on a wooden board, the way the lesson builds it:
 * a coil of about 60 turns of enamelled wire on a 50 mm cardboard tube
 * (around 240 µH), a tuning capacitor with its knob, a germanium point
 * contact diode in glass, brass terminal posts for the antenna, the ground
 * and the earphone, and a high-impedance crystal earphone. Board 180 × 120 ×
 * 15 mm. No battery: the only energy is the one the antenna picks up.
 */
import { Anchor, Explode } from '../core/view';
import { Material } from '../materials/Material';
import { useDisposable, Wire } from '../shapes/Wire';
import type { PartMeta, Vec3 } from '../types';
import { helixGeometry } from './_helix';
import Diode from './diode';
import VariableCapacitor from './variable-capacitor';

const BOARD = { w: 180, d: 120, t: 15 };
const TOP = BOARD.t;
const COIL = { r: 25, length: 72, turns: 60, wire: 0.3, x: -42, z: -18 };
const CAP = { x: 48, z: -22 };
const POSTS: Record<string, Vec3> = {
  antena: [-75, TOP, 42],
  terra: [-50, TOP, 42],
  fone1: [58, TOP, 42],
  fone2: [78, TOP, 42],
};
const DIODE = { x: 18, y: TOP + 14, z: 26 };

function Post({ at }: { at: Vec3 }) {
  return (
    <group position={at}>
      <mesh position={[0, 1.5, 0]}>
        <cylinderGeometry args={[5, 5, 3, 24]} />
        <Material preset="brass" />
      </mesh>
      <mesh position={[0, 8, 0]}>
        <cylinderGeometry args={[2, 2, 12, 16]} />
        <Material preset="brass" />
      </mesh>
      <mesh position={[0, 10, 0]}>
        <cylinderGeometry args={[4.5, 4.5, 4, 6]} />
        <Material preset="brass" />
      </mesh>
    </group>
  );
}

/** Point on top of a post, where the wires are clamped. */
const top = (k: keyof typeof POSTS, dy = 6): Vec3 => {
  const [x, y, z] = POSTS[k]!;
  return [x, y + dy, z];
};

export const meta: PartMeta = {
  id: 'crystal-radio',
  label: 'Rádio de galena montado',
  category: 'placas',
  summary:
    'Rádio de galena numa tábua: bobina em tubo de papelão, capacitor variável com botão, diodo de germânio, bornes para a antena, o terra e o fone, e um fone de cristal. Funciona sem pilha.',
  defaults: {},
  annotations: [
    { at: [0, 0, 0], anchor: 'cr-coil', text: 'Bobina: 60 espiras num tubo de 50 mm' },
    { at: [0, 0, 0], anchor: 'cr-cap', text: 'Capacitor variável: o botão escolhe a estação' },
    { at: [0, 0, 0], anchor: 'cr-diode', text: 'Diodo de germânio: o detector' },
    { at: [0, 0, 0], anchor: 'cr-ant', text: 'Bornes da antena e do terra' },
    { at: [0, 0, 0], anchor: 'cr-phone', text: 'Fone de cristal, de alta impedância' },
  ],
  explode: true,
  describe: () =>
    'Rádio de galena sobre uma tábua de madeira de 18 × 12 cm. À esquerda, uma bobina de fio de cobre esmaltado enrolada num tubo de papelão deitado. À direita, um capacitor variável de placas de alumínio com um botão preto. Na frente, um diodo pequeno de vidro entre dois fios, quatro bornes de latão (antena, terra e os dois do fone) e um fone de ouvido preto com fio.',
  view: [0.35, 0.75, 1],
};

export default function CrystalRadio() {
  const coil = useDisposable(
    () => helixGeometry(COIL.r + COIL.wire, COIL.turns, COIL.length * 0.8, COIL.wire),
    [],
  );
  const coilY = TOP + COIL.r + 2;
  const coilEnds: [Vec3, Vec3] = [
    [COIL.x - COIL.length * 0.4, coilY - COIL.r, COIL.z],
    [COIL.x + COIL.length * 0.4, coilY - COIL.r, COIL.z],
  ];

  return (
    <group>
      <mesh position={[0, BOARD.t / 2, 0]}>
        <boxGeometry args={[BOARD.w, BOARD.t, BOARD.d]} />
        <Material preset="lacquer" color="#a8723f" roughness={0.55} />
      </mesh>
      {/* Coil on its cardboard tube, held by two wooden saddles. */}
      <Explode offset={[0, 40, 0]}>
        <group position={[COIL.x, coilY, COIL.z]}>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[COIL.r, COIL.r, COIL.length, 48, 1, true]} />
            <Material preset="paper" color="#c9a877" side={2} />
          </mesh>
          <mesh geometry={coil}>
            <Material preset="magnetWire" />
          </mesh>
        </group>
        <Anchor name="cr-coil" position={[COIL.x, coilY + COIL.r, COIL.z]} />
      </Explode>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[COIL.x + s * (COIL.length / 2 - 6), TOP + 4, COIL.z]}>
          <boxGeometry args={[8, 8, COIL.r * 1.6]} />
          <Material preset="lacquer" color="#8f5f33" />
        </mesh>
      ))}
      {/* Tuning capacitor with its knob towards the front. */}
      <Explode offset={[0, 30, 0]}>
        <group position={[CAP.x, TOP, CAP.z]}>
          <VariableCapacitor turn={70} />
          <mesh position={[0, 19, 38]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[12, 13, 12, 36]} />
            <Material preset="absBlack" />
          </mesh>
          <Anchor name="cr-cap" position={[0, 34, 0]} />
        </group>
      </Explode>
      {/* Diode on two posts. */}
      <Explode offset={[0, 26, 0]}>
        <group position={[DIODE.x, DIODE.y, DIODE.z]}>
          <Diode variant="sinal" code="1N34A" />
        </group>
        <Anchor name="cr-diode" position={[DIODE.x, DIODE.y + 3, DIODE.z]} />
      </Explode>
      {Object.entries(POSTS).map(([k, at]) => (
        <Post key={k} at={at} />
      ))}
      <Anchor name="cr-ant" position={top('antena', 14)} />
      {/* Wiring: antenna to the top of the coil and the capacitor's stator. */}
      <Wire
        points={[
          top('antena'),
          [-75, TOP + 3, 20],
          coilEnds[0],
          [COIL.x - COIL.length * 0.4, TOP + 2, COIL.z],
        ]}
        radius={0.6}
        smooth
        material={{ preset: 'copper' }}
      />
      <Wire
        points={[
          top('terra'),
          [-50, TOP + 2, 10],
          [COIL.x + COIL.length * 0.4, TOP + 2, COIL.z + 6],
          coilEnds[1],
        ]}
        radius={0.6}
        smooth
        material={{ preset: 'copper' }}
      />
      <Wire
        points={[
          coilEnds[0].map((v, i) => (i === 1 ? TOP + 1.5 : v)) as Vec3,
          [0, TOP + 1.5, -40],
          [CAP.x + 17, TOP + 3, CAP.z + 19],
        ]}
        radius={0.6}
        smooth
        material={{ preset: 'copper' }}
      />
      <Wire
        points={[
          [CAP.x + 17, TOP + 3, CAP.z + 19],
          [DIODE.x - 22, TOP + 6, DIODE.z],
          [DIODE.x - 14, DIODE.y, DIODE.z],
        ]}
        radius={0.6}
        smooth
        material={{ preset: 'copper' }}
      />
      <Wire
        points={[[DIODE.x + 14, DIODE.y, DIODE.z], [50, TOP + 8, 36], top('fone1')]}
        radius={0.6}
        smooth
        material={{ preset: 'copper' }}
      />
      <Wire
        points={[top('terra', 3), [0, TOP + 1.5, 54], top('fone2', 3)]}
        radius={0.6}
        smooth
        material={{ preset: 'copper' }}
      />
      {/* Crystal earphone and its cord. */}
      <Explode offset={[0, 0, 30]}>
        <group position={[60, 2, 78]}>
          <mesh position={[22, 7, 10]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[9, 9, 12, 32]} />
            <Material preset="absBlack" />
          </mesh>
          <mesh position={[22, 7, 2]}>
            <sphereGeometry args={[5, 24, 16]} />
            <Material preset="absBlack" />
          </mesh>
          <Anchor name="cr-phone" position={[22, 16, 10]} />
        </group>
        <Wire
          points={[top('fone1', 2), [62, TOP + 2, 64], [82, 9, 84]]}
          radius={1.1}
          smooth
          material={{ preset: 'absBlack' }}
        />
        <Wire
          points={[top('fone2', 2), [80, TOP + 2, 62], [82, 9, 84]]}
          radius={1.1}
          smooth
          material={{ preset: 'absBlack' }}
        />
      </Explode>
    </group>
  );
}
