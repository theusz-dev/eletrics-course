/**
 * Francis turbine of a small hydro plant (a few megawatts, tens of metres
 * of head), vertical shaft, without the generator: the steel spiral case
 * that wraps the machine and narrows as it feeds water all the way round,
 * the ring of fixed stay vanes, the ring of wicket gates (guide vanes) that
 * the governor turns to open or close the flow, the runner with its curved
 * blades between the crown and the band, and the draft tube that takes the
 * water out below. Typical proportions for a runner of 800 mm.
 *
 * `opening` turns the wicket gates (0 = closed, 1 = fully open); `running`
 * spins the runner. The cutaway opens the spiral case and the draft tube.
 */
import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { DoubleSide, ExtrudeGeometry, Shape, type Group } from 'three';
import { formatNumber } from '../core/format';
import { useReducedMotion } from '../core/motion';
import { Anchor, Explode } from '../core/view';
import { Material } from '../materials/Material';
import { useDisposable } from '../shapes/Wire';
import type { PartMeta, PartProps } from '../types';

export interface FrancisTurbineProps {
  /** Wicket gate opening, 0 to 1. */
  opening?: number;
  running?: boolean;
}

const AXIS_Y = 1400;
const RUNNER_R = 400;
const GATE_R = 560;
const GATES = 16;
const BLADES = 13;
const SPIRAL_SEGMENTS = 14;

const resolve = (props: PartProps) => {
  const p = { ...meta.defaults, ...props };
  return {
    opening: Math.min(Math.max(Number(p.opening), 0), 1),
    running: p.running === true,
  };
};

export const meta: PartMeta = {
  id: 'francis-turbine',
  label: 'Turbina Francis',
  category: 'energia',
  summary:
    'Turbina Francis de eixo vertical: caixa espiral, pré-distribuidor, palhetas do distribuidor que abrem e fecham a passagem, rotor de pás curvas e tubo de sucção.',
  defaults: { opening: 0.7, running: false },
  controls: {
    opening: { kind: 'number', label: 'Abertura das palhetas', min: 0, max: 1, step: 0.05 },
    running: { kind: 'toggle', label: 'Girando' },
  },
  annotations: [
    {
      at: [0, 0, 0],
      anchor: 'ft-spiral',
      text: 'Caixa espiral: estreita para a água entrar igual em toda a volta',
    },
    {
      at: [0, 0, 0],
      anchor: 'ft-gates',
      text: 'Palhetas do distribuidor: o regulador abre e fecha',
    },
    {
      at: [0, 0, 0],
      anchor: 'ft-runner',
      text: 'Rotor: a água entra pela borda e sai por baixo',
      exploded: true,
    },
    {
      at: [0, 0, 0],
      anchor: 'ft-draft',
      text: 'Tubo de sucção: recupera a energia da água que sai',
    },
    { at: [0, 0, 0], anchor: 'ft-shaft', text: 'Eixo: sobe até o gerador' },
  ],
  explode: true,
  cutaway: true,
  cut: { normal: [0, 0, -1], through: [0, 0, 0] },
  describe: (props) => {
    const p = resolve(props);
    return `Turbina Francis de eixo vertical com rotor de 800 mm e ${BLADES} pás. A água chega pela caixa espiral, passa pelas ${GATES} palhetas do distribuidor, ${p.opening < 0.05 ? 'que estão fechadas' : `abertas a ${formatNumber(Math.round(p.opening * 100), 3)} %`}, gira o rotor e desce pelo tubo de sucção.`;
  },
  view: [0.7, 0.75, 1],
  ground: 'nenhum',
  animated: (p) => p.running === true,
};

/** A curved runner blade in the horizontal plane, extruded down. */
function bladeShape() {
  const s = new Shape();
  const r0 = 120;
  const r1 = RUNNER_R - 10;
  const sweep = 0.9;
  const n = 12;
  for (let k = 0; k <= n; k++) {
    const t = k / n;
    const r = r0 + (r1 - r0) * t;
    const a = sweep * (1 - t) ** 1.4;
    if (k === 0) s.moveTo(r * Math.cos(a), r * Math.sin(a));
    else s.lineTo(r * Math.cos(a), r * Math.sin(a));
  }
  for (let k = n; k >= 0; k--) {
    const t = k / n;
    const r = r0 + (r1 - r0) * t;
    const a = sweep * (1 - t) ** 1.4 + 0.04 + 0.03 * (1 - t);
    s.lineTo(r * Math.cos(a), r * Math.sin(a));
  }
  return s;
}

export default function FrancisTurbine(props: FrancisTurbineProps) {
  const p = resolve(props as PartProps);
  const reduced = useReducedMotion();
  const runner = useRef<Group>(null);
  useFrame((_, dt) => {
    if (!runner.current || !p.running) return;
    runner.current.rotation.y -= 2 * Math.PI * (reduced ? 0.1 : 0.5) * Math.min(dt, 0.05);
  });
  const blade = useDisposable(
    () => new ExtrudeGeometry(bladeShape(), { depth: 300, bevelEnabled: false, curveSegments: 4 }),
    [],
  );
  // Gate angle: closed gates lie nearly tangent and overlap; open ones turn towards the centre.
  const gateAngle = 0.15 + p.opening * 0.75;
  const shell = <Material preset="steel" color="#3f6f8f" roughness={0.5} clip side={DoubleSide} />;

  return (
    <group>
      {/* Spiral case: torus segments that narrow as they go round. */}
      <group position={[0, AXIS_Y, 0]}>
        {Array.from({ length: SPIRAL_SEGMENTS }, (_, k) => {
          const t = k / SPIRAL_SEGMENTS;
          const tube = 300 - 210 * t;
          const radius = GATE_R + 120 + tube;
          const arc = (Math.PI * 2) / SPIRAL_SEGMENTS + 0.02;
          return (
            <mesh key={k} rotation={[Math.PI / 2, 0, -t * Math.PI * 2]}>
              <torusGeometry args={[radius, tube, 20, 8, arc]} />
              {shell}
            </mesh>
          );
        })}
        {/* Inlet pipe, where the penstock bolts on. */}
        <mesh position={[GATE_R + 420, 0, -700]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[300, 300, 900, 32, 1, true]} />
          {shell}
        </mesh>
        <Anchor name="ft-spiral" position={[-(GATE_R + 300), 280, 0]} />
        {/* Stay ring (top and bottom covers). */}
        {[-1, 1].map((s) => (
          <mesh key={s} position={[0, s * 160, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <ringGeometry args={[RUNNER_R + 20, GATE_R + 140, 64]} />
            <Material preset="steel" color="#5a6670" roughness={0.5} side={DoubleSide} />
          </mesh>
        ))}
        {/* Wicket gates. */}
        {Array.from({ length: GATES }, (_, k) => {
          const a = (k / GATES) * Math.PI * 2;
          return (
            <group key={k} rotation={[0, a, 0]}>
              <group position={[GATE_R, 0, 0]} rotation={[0, Math.PI / 2 - gateAngle, 0]}>
                <mesh>
                  <boxGeometry args={[200, 300, 14]} />
                  <Material preset="steel" color="#c9a640" roughness={0.45} />
                </mesh>
                <mesh position={[0, 230, 0]}>
                  <cylinderGeometry args={[10, 10, 160, 12]} />
                  <Material preset="steel" />
                </mesh>
              </group>
            </group>
          );
        })}
        <Anchor name="ft-gates" position={[GATE_R * 0.7, 240, GATE_R * 0.7]} />
      </group>
      {/* Runner and shaft: lift out in the exploded view. */}
      <Explode offset={[0, 1400, 0]}>
        <group position={[0, AXIS_Y, 0]} ref={runner}>
          <mesh position={[0, 150, 0]}>
            <cylinderGeometry args={[RUNNER_R, RUNNER_R - 20, 40, 48]} />
            <Material preset="steel" color="#b9b2a2" roughness={0.3} />
          </mesh>
          <mesh position={[0, -150, 0]}>
            <cylinderGeometry args={[RUNNER_R - 10, RUNNER_R - 60, 40, 48, 1, true]} />
            <Material preset="steel" color="#b9b2a2" roughness={0.3} side={DoubleSide} />
          </mesh>
          <mesh position={[0, -40, 0]}>
            <coneGeometry args={[130, 260, 32]} />
            <Material preset="steel" color="#b9b2a2" roughness={0.3} />
          </mesh>
          {Array.from({ length: BLADES }, (_, k) => (
            <mesh
              key={k}
              geometry={blade}
              rotation={[Math.PI / 2, 0, (k / BLADES) * Math.PI * 2]}
              position={[0, 140, 0]}
            >
              <Material preset="steel" color="#c2bba9" roughness={0.3} side={DoubleSide} />
            </mesh>
          ))}
          <mesh position={[0, 900, 0]}>
            <cylinderGeometry args={[90, 90, 1500, 32]} />
            <Material preset="steel" roughness={0.25} />
          </mesh>
          <mesh position={[0, 1600, 0]}>
            <cylinderGeometry args={[220, 220, 60, 40]} />
            <Material preset="steel" color="#5a6670" roughness={0.4} />
          </mesh>
          <Anchor name="ft-runner" position={[RUNNER_R, -40, 0]} />
          <Anchor name="ft-shaft" position={[100, 1300, 0]} />
        </group>
      </Explode>
      {/* Draft tube: a cone that widens downwards. */}
      <mesh position={[0, AXIS_Y - 170 - 600, 0]}>
        <cylinderGeometry args={[RUNNER_R - 50, RUNNER_R + 150, 1200, 40, 1, true]} />
        {shell}
      </mesh>
      <Anchor name="ft-draft" position={[RUNNER_R + 120, AXIS_Y - 900, 0]} />
    </group>
  );
}
