/**
 * A bar of silicon with a PN junction, big enough to look inside (lesson
 * 9.1): holes (rings) on the P side, free electrons (blue balls) on the N
 * side, and between them the depletion region, with the fixed ions of the
 * dopants (− on the P side, + on the N side) and no carriers. The width of
 * the region and the speed of the carriers come from the lesson's maths.
 * Colours and sizes are a diagram: atoms are not to scale.
 */
import { useFrame } from '@react-three/fiber';
import { useLayoutEffect, useMemo, useRef } from 'react';
import { Object3D, SphereGeometry, TorusGeometry, type InstancedMesh } from 'three';
import { formatNumber } from '../core/format';
import { useReducedMotion } from '../core/motion';
import { Material } from '../materials/Material';
import { Wire, useDisposable } from '../shapes/Wire';
import type { PartMeta, PartProps, Vec3 } from '../types';
import { useSmooth } from './_em-kit';
import { RoundedBox, SUPPLY_POSTS, SmallSupply, Tag } from './_lesson-scene-kit';

export interface PnJunctionProps {
  /** Applied voltage (P relative to N). */
  volts?: number;
  /** Width of the depletion region (µm). */
  width?: number;
  /** Speed of the carriers that cross (mm/s in the model); 0 = blocked. */
  drift?: number;
}

const L = 150;
const T = 34;
const Y = 78;
/** Millimetres of the model per micrometre of depletion region. */
const MM_PER_UM = 46;
const CONTACT = 7;
const FRONT = T / 2 + 0.3;

const HOLE = '#d8342a';
const ELECTRON = '#1f6fe0';

const read = (props: PartProps) => {
  const p = { ...meta.defaults, ...props };
  return {
    volts: Number(p.volts) || 0,
    width: Math.max(0, Number(p.width) || 0),
    drift: Math.max(0, Number(p.drift) || 0),
  };
};

export const meta: PartMeta = {
  id: 'pn-junction',
  label: 'Junção PN por dentro',
  category: 'semicondutores',
  summary:
    'Barra de silício com um lado P e um lado N: lacunas, elétrons livres, camada de depleção com os íons fixos e a fonte ligada nas pontas.',
  defaults: { volts: 0, width: 0.43, drift: 0 },
  controls: {
    volts: { kind: 'number', label: 'Tensão aplicada', min: -10, max: 0.75, step: 0.05, unit: 'V' },
    width: {
      kind: 'number',
      label: 'Camada de depleção',
      min: 0.1,
      max: 1.7,
      step: 0.01,
      unit: 'µm',
    },
    drift: { kind: 'number', label: 'Velocidade dos portadores', min: 0, max: 80, step: 1 },
  },
  annotations: [
    { at: [-L * 0.33, Y + T / 2, FRONT], text: 'Lado P: lacunas (anéis vermelhos)' },
    { at: [L * 0.33, Y + T / 2, FRONT], text: 'Lado N: elétrons livres (bolinhas azuis)' },
    { at: [0, Y + T / 2, FRONT], text: 'Camada de depleção: só íons fixos, sem portadores' },
    { at: [-L / 2 - 4, Y, FRONT], text: 'Contato de metal do anodo' },
    { at: [L / 2 + 4, Y, FRONT], text: 'Contato de metal do catodo' },
  ],
  describe: (props) => {
    const p = read(props);
    return `Barra de silício com junção PN e ${formatNumber(p.volts)} V aplicados. A camada de depleção tem cerca de ${formatNumber(p.width)} µm. ${p.drift > 0 ? 'Elétrons passam para o lado P e lacunas para o lado N: há corrente.' : 'Quase nenhum portador atravessa.'}`;
  },
  view: [0.26, 0.34, 1.3],
  stage: { margin: 1.08 },
  animated: (props) => read(props).drift > 0,
};

/** Dopant sites, a slightly irregular lattice, the same on every page. */
const SITES: Vec3[] = (() => {
  const out: Vec3[] = [];
  let seed = 7;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const j = () => (rand() - 0.5) * 3.4;
  for (let x = -L / 2 + 5; x < L / 2 - 2; x += 8.7)
    for (const y of [-11.5, -3.8, 3.8, 11.5])
      for (const z of [-11, 0, 11]) out.push([x + j(), y + j() * 0.7, z + j() * 0.7]);
  return out;
})();
const N_SITES = SITES.length;
const MOVING = 44;

export default function PnJunction(props: PnJunctionProps) {
  const p = read(props as PartProps);
  const reduced = useReducedMotion();
  const holes = useRef<InstancedMesh>(null);
  const electrons = useRef<InstancedMesh>(null);
  const travel = useRef(0);
  const half = useRef(0);
  const drift = useRef(p.drift);
  useLayoutEffect(() => {
    drift.current = p.drift;
  });
  const dummy = useMemo(() => new Object3D(), []);
  const ring = useDisposable(() => new TorusGeometry(1.75, 0.55, 12, 24), []);
  const ball = useDisposable(() => new SphereGeometry(1.7, 18, 14), []);

  /** Carriers: the ones at rest outside the region, then the stream that crosses. */
  const place = () => {
    const h = holes.current;
    const e = electrons.current;
    if (!h || !e) return;
    const set = (m: InstancedMesh, i: number, at: Vec3, s: number) => {
      dummy.position.set(...at);
      dummy.scale.setScalar(Math.max(s, 0.0001));
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    };
    SITES.forEach((site, i) => {
      // Shrinks as the edge of the region sweeps over it.
      const free = Math.max(0, Math.min(1, (Math.abs(site[0]) - half.current) / 2.5));
      set(h, i, site, site[0] < 0 ? free : 0);
      set(e, i, site, site[0] >= 0 ? free : 0);
    });
    const run = L * 0.72;
    for (let k = 0; k < MOVING; k++) {
      const lane = SITES[(k * 5) % N_SITES]!;
      const d = (travel.current + (k * run) / MOVING) % run;
      // They fade a little after crossing: recombination.
      const past = d - L / 2;
      const s =
        drift.current > 0 ? Math.min(1, d / 6) * (past > 0 ? 1 - past / (run - L / 2) : 1) : 0;
      set(h, N_SITES + k, [-L / 2 + d, lane[1] + 3.6, lane[2] + 2], s);
      set(e, N_SITES + k, [L / 2 - d, lane[1] - 3.6, lane[2] - 2], s);
    }
    h.instanceMatrix.needsUpdate = true;
    e.instanceMatrix.needsUpdate = true;
  };

  const slab = useRef<InstancedMesh>(null);
  const ions = useRef<{ children: Object3D[] } | null>(null);
  useSmooth(
    [(p.width * MM_PER_UM) / 2],
    ([v]) => {
      half.current = Math.min(v!, L / 2 - 4);
      if (slab.current) slab.current.scale.x = Math.max(half.current * 2, 0.1);
      ions.current?.children.forEach((child, i) => {
        const site = SITES_FRONT[i]!;
        child.visible = Math.abs(site[0]) < half.current;
      });
      place();
    },
    7,
  );
  useFrame((_, dt) => {
    if (drift.current <= 0) return;
    if (!reduced) travel.current += drift.current * Math.min(dt, 0.05);
    place();
  });

  const supply: Vec3 = [0, 0, -22];
  const post = (k: 'pos' | 'neg'): Vec3 => {
    const q = SUPPLY_POSTS[k];
    return [q[0] + supply[0], q[1] + supply[1], q[2] + supply[2] + 6];
  };
  // The supply's + goes to P when the voltage is positive; reversed otherwise.
  const forward = p.volts >= 0;
  const lead = (side: -1 | 1): Vec3[] => {
    const terminal = post(side === -1 ? (forward ? 'pos' : 'neg') : forward ? 'neg' : 'pos');
    const x = side * (L / 2 + CONTACT + 14);
    return [
      [side * (L / 2 + CONTACT - 1), Y, 0],
      [x, Y, 0],
      [x, 3, 14],
      [terminal[0], 3, 30 + (side === -1 ? 0 : 9)],
      [terminal[0], terminal[1], terminal[2] + 12],
      terminal,
    ];
  };

  return (
    <group>
      <SmallSupply text={`${formatNumber(Math.abs(p.volts))} V`} position={supply} />
      {([-1, 1] as const).map((side) => {
        const positive = (side === -1) === forward;
        return (
          <group key={side}>
            <RoundedBox
              size={[CONTACT, T + 4, T + 4]}
              radius={1.2}
              position={[side * (L / 2 + CONTACT / 2), Y, 0]}
            >
              <Material preset="aluminum" roughness={0.28} />
            </RoundedBox>
            <Wire
              points={lead(side)}
              radius={1.7}
              bend={8}
              radial={16}
              material={{ preset: 'pvc', color: positive ? '#c21f1b' : '#1c1c1e' }}
            />
            {/* Stand under each end of the bar. */}
            <RoundedBox
              size={[9, Y - T / 2, 26]}
              radius={1.4}
              position={[side * (L / 2 - 12), (Y - T / 2) / 2, 0]}
            >
              <Material preset="polycarbonate" roughness={0.15} />
            </RoundedBox>
            <Tag
              text={side === -1 ? 'P' : 'N'}
              width={15}
              height={15}
              color="#ffffff"
              background={side === -1 ? '#b3261d' : '#1650b0'}
              position={[side * (L / 2 - 10), Y + T / 2 + 10, 0]}
            />
          </group>
        );
      })}

      <group position={[0, Y, 0]}>
        {/* Carriers first, so the clear crystal is drawn over them. */}
        <instancedMesh ref={holes} args={[ring, undefined, N_SITES + MOVING]} frustumCulled={false}>
          <Material color={HOLE} roughness={0.4} emissive={HOLE} emissiveIntensity={0.25} />
        </instancedMesh>
        <instancedMesh
          ref={electrons}
          args={[ball, undefined, N_SITES + MOVING]}
          frustumCulled={false}
        >
          <Material color={ELECTRON} roughness={0.3} emissive={ELECTRON} emissiveIntensity={0.3} />
        </instancedMesh>
        <group ref={ions as never}>
          {SITES_FRONT.map((site, i) => (
            <group key={i} position={site}>
              <RoundedBox size={[4.6, 4.6, 4.6]} radius={0.9}>
                <Material color={site[0] < 0 ? '#f0b8b1' : '#b4cdf4'} roughness={0.5} />
              </RoundedBox>
              <mesh position={[0, 0, 2.5]}>
                <boxGeometry args={[2.8, 0.7, 0.3]} />
                <Material color={site[0] < 0 ? '#8d1a12' : '#123f8c'} />
              </mesh>
              {site[0] >= 0 && (
                <mesh position={[0, 0, 2.5]}>
                  <boxGeometry args={[0.7, 2.8, 0.3]} />
                  <Material color="#123f8c" />
                </mesh>
              )}
            </group>
          ))}
        </group>

        {/* The crystal: tinted halves and the clear region between them. */}
        {([-1, 1] as const).map((side) => (
          <mesh key={side} position={[(side * L) / 4, 0, 0]} renderOrder={6}>
            <boxGeometry args={[L / 2 - 0.05, T, T]} />
            <Material
              color={side === -1 ? '#ef7a6e' : '#5f97ee'}
              roughness={0.08}
              clearcoat={1}
              transparent
              opacity={0.2}
              depthWrite={false}
            />
          </mesh>
        ))}
        <mesh ref={slab as never} renderOrder={7}>
          <boxGeometry args={[1, T + 0.8, T + 0.8]} />
          <Material color="#fff3c4" roughness={0.1} transparent opacity={0.34} depthWrite={false} />
        </mesh>
      </group>
    </group>
  );
}

/** Ions are drawn only on the front layer, where they can be read. */
const SITES_FRONT: Vec3[] = SITES.filter((s) => s[2] > 6);
