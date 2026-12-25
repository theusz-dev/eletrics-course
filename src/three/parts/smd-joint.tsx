/**
 * Close-up of two 0805 chip parts side by side after reflow. The left one
 * shows the chosen result; the right one is always a good joint, to compare.
 * `pasta` is the board before the oven: paste printed on the pads and the
 * chips resting on it.
 */
import { ExtrudeGeometry, Shape } from 'three';
import { Anchor } from '../core/view';
import { Material } from '../materials/Material';
import { PrintedCircuitBoard } from '../pcb/PrintedCircuitBoard';
import type { PcbLayout } from '../pcb/layout';
import { useDisposable } from '../shapes/Wire';
import type { PartAnnotation, PartMeta, PartProps } from '../types';

export type SmdResult = 'pasta' | 'boa' | 'fria' | 'ponte' | 'lapide';

export interface SmdJointProps {
  result?: SmdResult;
}

const LABELS: Record<SmdResult, string> = {
  pasta: 'Antes do forno (pasta e peça)',
  boa: 'Boa (lisa e côncava)',
  fria: 'Fria (bolinhas sem fundir)',
  ponte: 'Ponte entre as duas peças',
  lapide: 'Lápide (uma ponta em pé)',
};
const RESULTS = Object.keys(LABELS) as SmdResult[];
const resultOf = (v: unknown): SmdResult =>
  RESULTS.includes(v as SmdResult) ? (v as SmdResult) : 'boa';

/** Board and 0805 (mm): 2 × 1,25 × 0,5. */
const BOARD = { w: 7, h: 4.6, t: 1 };
const CHIP = { l: 2, w: 1.25, t: 0.5, end: 0.35 };
const PAD = { l: 1, w: 1.4, x: 0.95 };
const XS = [-1.4, 1.4];
const TOP = BOARD.t;

/* The chips lie along z, side by side along x. */
const LAYOUT: PcbLayout = {
  width: BOARD.w,
  height: BOARD.h,
  thickness: BOARD.t,
  corner: 0.4,
  mask: 'verde',
  copper: 'top',
  pads: XS.flatMap((x, i) =>
    [-PAD.x, PAD.x].map((z, j) => ({
      id: `P${i}${j}`,
      at: [BOARD.w / 2 + x, BOARD.h / 2 + z] as [number, number],
      shape: 'square' as const,
      size: PAD.w,
    })),
  ),
};

/** Concave fillet from the chip end down to the pad edge, seen from the side. */
function filletGeometry() {
  const s = new Shape();
  s.moveTo(0, 0);
  s.lineTo(0.42, 0);
  s.quadraticCurveTo(0.08, 0.08, 0, 0.42);
  s.closePath();
  const g = new ExtrudeGeometry(s, { depth: CHIP.w, bevelEnabled: false });
  g.translate(0, 0, -CHIP.w / 2);
  return g;
}

function Chip({ x, tilt = 0 }: { x: number; tilt?: number }) {
  // Tombstone: the chip turns around the end that stayed soldered.
  return (
    <group position={[x, TOP + 0.06, -CHIP.l / 2]} rotation={[-tilt, 0, 0]}>
      <group position={[0, CHIP.t / 2, CHIP.l / 2]}>
        <mesh castShadow>
          <boxGeometry args={[CHIP.w, CHIP.t, CHIP.l - 2 * CHIP.end]} />
          <Material preset="ceramicWhite" />
        </mesh>
        <mesh position={[0, CHIP.t / 2 + 0.01, 0]}>
          <boxGeometry args={[CHIP.w * 0.96, 0.02, CHIP.l - 2 * CHIP.end]} />
          <Material preset="epoxyBlack" />
        </mesh>
        {[-1, 1].map((end) => (
          <mesh key={end} position={[0, 0, (end * (CHIP.l - CHIP.end)) / 2]} castShadow>
            <boxGeometry args={[CHIP.w + 0.02, CHIP.t + 0.02, CHIP.end]} />
            <Material preset="tin" />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function Joints({ x, result }: { x: number; result: SmdResult }) {
  const fillet = useDisposable<ExtrudeGeometry>(filletGeometry, []);
  return (
    <>
      {[-1, 1].map((end) => {
        if (result === 'pasta' || result === 'fria')
          return (
            <group key={end} position={[x, TOP, end * PAD.x]}>
              {Array.from({ length: 30 }, (_, i) => (
                <mesh
                  key={i}
                  position={[
                    -0.5 + (i % 6) * 0.2,
                    result === 'fria' ? 0.1 + (i % 2) * 0.06 : 0.07,
                    -0.34 + Math.floor(i / 6) * 0.17,
                  ]}
                >
                  <sphereGeometry args={[0.12, 8, 6]} />
                  <Material preset="solder" color="#8d9092" roughness={0.75} />
                </mesh>
              ))}
            </group>
          );
        // The lifted end of a tombstone keeps only a flat puddle of solder.
        if (result === 'lapide' && end === 1)
          return (
            <mesh key={end} position={[x, TOP + 0.06, PAD.x]} scale={[0.55, 0.14, 0.45]}>
              <sphereGeometry args={[1, 24, 12]} />
              <Material preset="solder" />
            </mesh>
          );
        return (
          <mesh
            key={end}
            geometry={fillet}
            position={[x, TOP, (end * CHIP.l) / 2]}
            rotation={[0, (-end * Math.PI) / 2, 0]}
            castShadow
          >
            <Material preset="solder" />
          </mesh>
        );
      })}
    </>
  );
}

export default function SmdJoint(props: PartProps) {
  const result = resultOf(props.result);
  return (
    <group>
      <PrintedCircuitBoard layout={LAYOUT} />
      <Joints x={XS[0]!} result={result} />
      <Joints x={XS[1]!} result={result === 'pasta' ? 'pasta' : 'boa'} />
      <Chip x={XS[0]!} tilt={result === 'lapide' ? 1.1 : 0} />
      <Chip x={XS[1]!} />
      {result === 'ponte' && (
        <mesh position={[0, TOP + 0.12, -PAD.x]} scale={[1.2, 0.22, 0.4]} castShadow>
          <sphereGeometry args={[1, 24, 12]} />
          <Material preset="solder" />
        </mesh>
      )}
      <Anchor name="peca" position={[XS[0]!, TOP + 0.65, 0]} />
      <Anchor name="junta" position={[XS[1]!, TOP + 0.25, PAD.x + 0.3]} />
    </group>
  );
}

const annotations = (props: Record<string, unknown>): PartAnnotation[] => [
  {
    anchor: 'peca',
    at: [XS[0]!, TOP + 0.65, 0],
    text:
      resultOf(props.result) === 'lapide'
        ? 'Uma ponta subiu: a peça não faz contato'
        : 'Chip 0805, de 2,0 × 1,25 mm',
  },
  {
    anchor: 'junta',
    at: [XS[1]!, TOP + 0.25, PAD.x + 0.3],
    text: 'Junta de referência: a solda sobe pela ponta numa rampa côncava',
  },
];

export const meta: PartMeta = {
  id: 'smd-joint',
  label: 'Solda SMD de um chip 0805',
  category: 'placas',
  summary: 'Antes do forno, junta boa e três defeitos comuns do refluxo.',
  defaults: { result: 'boa' },
  controls: {
    result: {
      kind: 'select',
      label: 'Resultado',
      options: RESULTS.map((value) => ({ value, label: LABELS[value] })),
    },
  },
  annotations,
  describe: (props) =>
    `Duas peças SMD lado a lado numa placa verde. A da direita serve de referência. A da esquerda mostra: ${LABELS[resultOf(props.result)]}.`,
  view: [1, 0.85, 0.7],
};
