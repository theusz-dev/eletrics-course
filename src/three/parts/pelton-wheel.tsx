/**
 * Pelton turbine of a farm micro hydro plant (a few kilowatts on 30 m to
 * 100 m of head), without its housing: a bronze runner of 240 mm pitch
 * diameter with 18 double-cup buckets, on a 30 mm shaft between two bearing
 * pedestals, and one nozzle with its spear valve aimed tangent to the pitch
 * circle. The jet hits the splitter ridge in the middle of each bucket and
 * leaves turned almost back on itself. Typical proportions of small Pelton
 * runners: buckets about three jet diameters wide, for a 25 mm jet here.
 *
 * `running` spins the runner and shows the jet; `spear` (0 to 1) opens the
 * spear valve: the needle backs off and the jet gets thicker.
 */
import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { DoubleSide, type Group } from 'three';
import { formatNumber } from '../core/format';
import { useReducedMotion } from '../core/motion';
import { Anchor, Explode } from '../core/view';
import { Material } from '../materials/Material';
import type { PartMeta, PartProps } from '../types';

export interface PeltonWheelProps {
  running?: boolean;
  /** Spear valve opening, 0 (closed) to 1. */
  spear?: number;
}

const Y = 230;
const R = 120;
const BUCKETS = 18;
const JET = 25;
const SHAFT = 15;

const resolve = (props: PartProps) => {
  const p = { ...meta.defaults, ...props };
  return {
    running: p.running === true,
    spear: Math.min(Math.max(Number(p.spear), 0), 1),
  };
};

export const meta: PartMeta = {
  id: 'pelton-wheel',
  label: 'Turbina Pelton',
  category: 'energia',
  summary:
    'Turbina Pelton de microcentral, sem a carcaça: roda de conchas duplas, eixo com mancais e o injetor com a agulha que regula o jato.',
  defaults: { running: false, spear: 0.7 },
  controls: {
    running: { kind: 'toggle', label: 'Água ligada' },
    spear: { kind: 'number', label: 'Abertura da agulha', min: 0, max: 1, step: 0.05 },
  },
  annotations: [
    { at: [0, 0, 0], anchor: 'pw-bucket', text: 'Concha dupla: o jato bate na aresta do meio' },
    { at: [0, 0, 0], anchor: 'pw-nozzle', text: 'Injetor: transforma a pressão em velocidade' },
    {
      at: [0, 0, 0],
      anchor: 'pw-spear',
      text: 'Agulha: avança ou recua e regula a vazão',
      exploded: true,
    },
    { at: [0, 0, 0], anchor: 'pw-bearing', text: 'Mancal de rolamento' },
    { at: [0, 0, 0], anchor: 'pw-shaft', text: 'Eixo: vai à polia ou direto ao gerador' },
  ],
  explode: true,
  describe: (props) => {
    const p = resolve(props);
    return `Turbina Pelton de microcentral com roda de 240 mm e 18 conchas duplas de bronze, eixo de 30 mm em dois mancais e um injetor com agulha${p.running ? `, com a água ligada e a agulha ${formatNumber(Math.round(p.spear * 100), 3)} % aberta` : ', parada'}. O jato sai do injetor tangente à roda e bate no meio de cada concha.`;
  },
  view: [0.75, 0.4, 1],
  animated: (p) => p.running === true,
};

function Bucket() {
  // Two half-ellipsoid cups side by side, open towards the incoming jet (−x).
  return (
    <group>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[0, 0, s * 11]} rotation={[0, 0, Math.PI / 2]} scale={[1, 0.9, 1]}>
          <sphereGeometry args={[13, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <Material preset="brass" color="#b08a4a" roughness={0.35} side={DoubleSide} />
        </mesh>
      ))}
      {/* Root that bolts the bucket to the disc. */}
      <mesh position={[8, -14, 0]}>
        <boxGeometry args={[10, 14, 14]} />
        <Material preset="brass" color="#a17d42" roughness={0.4} />
      </mesh>
    </group>
  );
}

export default function PeltonWheel(props: PeltonWheelProps) {
  const p = resolve(props as PartProps);
  const reduced = useReducedMotion();
  const runner = useRef<Group>(null);
  useFrame((_, dt) => {
    if (!runner.current || !p.running) return;
    const rps = reduced ? 0.1 : 0.6 * p.spear + 0.1;
    runner.current.rotation.z -= 2 * Math.PI * rps * Math.min(dt, 0.05);
  });
  const needle = 30 * (1 - p.spear);
  const jet = JET * Math.sqrt(Math.max(p.spear, 0.05));

  return (
    <group>
      {/* Base plate and bearing pedestals. */}
      <mesh position={[0, 8, 0]}>
        <boxGeometry args={[520, 16, 380]} />
        <Material preset="steel" color="#56606a" roughness={0.6} />
      </mesh>
      {[-1, 1].map((s) => (
        <group key={s} position={[0, 0, s * 150]}>
          <mesh position={[0, (Y - 16) / 2 + 16, 0]}>
            <boxGeometry args={[70, Y - 16 - 20, 40]} />
            <Material preset="steel" color="#3f6f8f" roughness={0.5} />
          </mesh>
          <mesh position={[0, Y, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[34, 34, 44, 32]} />
            <Material preset="steel" color="#3f6f8f" roughness={0.5} />
          </mesh>
          {s === 1 && <Anchor name="pw-bearing" position={[30, Y + 20, 0]} />}
        </group>
      ))}
      {/* Shaft. */}
      <mesh position={[0, Y, 40]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[SHAFT, SHAFT, 420, 24]} />
        <Material preset="steel" roughness={0.25} />
      </mesh>
      <Anchor name="pw-shaft" position={[0, Y, 235]} />
      {/* Runner: disc, hub and buckets. */}
      <group position={[0, Y, 0]} ref={runner}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[R - 6, R - 6, 14, 48]} />
          <Material preset="brass" color="#a8844a" roughness={0.4} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[32, 32, 40, 32]} />
          <Material preset="brass" color="#9a7a44" roughness={0.4} />
        </mesh>
        {Array.from({ length: BUCKETS }, (_, k) => {
          const a = (k / BUCKETS) * Math.PI * 2;
          return (
            <group key={k} rotation={[0, 0, a]}>
              <group position={[0, -R - 6, 0]}>
                <Bucket />
              </group>
            </group>
          );
        })}
      </group>
      <Anchor name="pw-bucket" position={[-20, Y - R - 22, 26]} />
      {/* Nozzle: pipe bend from below, body and tip, aimed at the bottom of the pitch circle. */}
      <Explode offset={[-90, 0, 0]}>
        <group position={[-150, Y - R - 6, 0]}>
          <mesh rotation={[0, 0, -Math.PI / 2]} position={[-40, 0, 0]}>
            <cylinderGeometry args={[28, 28, 80, 32]} />
            <Material preset="steel" color="#3f6f8f" roughness={0.45} />
          </mesh>
          <mesh rotation={[0, 0, -Math.PI / 2]} position={[15, 0, 0]}>
            <cylinderGeometry args={[JET / 2 + 4, 28, 30, 32]} />
            <Material preset="steel" color="#3f6f8f" roughness={0.45} />
          </mesh>
          <mesh position={[-80, -(Y - R - 6 - 16) / 2, 0]}>
            <cylinderGeometry args={[24, 24, Y - R - 6 - 16, 24]} />
            <Material preset="pvc" color="#8d949a" />
          </mesh>
          <Anchor name="pw-nozzle" position={[0, 34, 0]} />
          {/* Spear (needle) inside the tip: backs off as the valve opens. */}
          <group position={[-needle * 0.4, 0, 0]}>
            <mesh rotation={[0, 0, -Math.PI / 2]} position={[18, 0, 0]}>
              <coneGeometry args={[JET / 2, 30, 24]} />
              <Material preset="chrome" />
            </mesh>
            <mesh rotation={[0, 0, -Math.PI / 2]} position={[-30, 0, 0]}>
              <cylinderGeometry args={[5, 5, 70, 16]} />
              <Material preset="chrome" />
            </mesh>
            <Anchor name="pw-spear" position={[18, -18, 0]} />
          </group>
        </group>
      </Explode>
      {p.running && p.spear > 0.02 && (
        <mesh position={[-150 + 30 + 45, Y - R - 6, 0]} rotation={[0, 0, -Math.PI / 2]}>
          <cylinderGeometry args={[jet / 2, jet / 2, 90, 20]} />
          <Material color="#cfe6ff" roughness={0.1} transparent opacity={0.55} />
        </mesh>
      )}
    </group>
  );
}
