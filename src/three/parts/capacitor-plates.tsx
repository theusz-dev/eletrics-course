/* eslint-disable react-hooks/immutability, react-hooks/refs -- React Three Fiber mutates three.js objects every frame; these React Compiler rules do not apply here (the compiler is not used). */
/**
 * A capacitor reduced to its idea (lesson 4.3): two metal plates and the
 * insulator between them, charged by a 9 V battery. Blue electrons leave one
 * plate and pile up on the other through the wires, never across the gap. The
 * number drawn follows Q = C · V with the real capacitance of the plates;
 * with the battery taken away the charge stays and the voltage follows the gap.
 */
import { useFrame } from '@react-three/fiber';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { BoxGeometry, Object3D, type Group, type InstancedMesh } from 'three';
import { DIELECTRICS, plateCapacitance, type Dielectric } from '../../lessons/m04/placas';
import { formatFarads, formatNumber } from '../core/format';
import { damp, useReducedMotion } from '../core/motion';
import { useView } from '../core/view';
import { useQuality } from '../core/quality';
import { Material } from '../materials/Material';
import { roundedPath } from '../shapes/geometry';
import { useDisposable, Wire } from '../shapes/Wire';
import type { PartMeta, PartProps, Vec3 } from '../types';
import Battery9v from './battery-9v';
import { merge } from './_power-shared';
import { Readout } from './_readout';

export interface CapacitorPlatesProps {
  /** The battery is wired to the plates. */
  connected?: boolean;
  /** Distance between the plates (mm). */
  gap?: number;
  /** Side of the square plates (mm). */
  side?: number;
  dielectric?: Dielectric;
}

const VOLTS = 9;
const PLATE_T = 1.6;
const AXIS_Y = 38;
const BATTERY: Vec3 = [-54, 0, 26];
/** How far the battery moves away when it is taken off. */
const AWAY = 26;
const MAX = 150;
/** Electrons drawn per picofarad at 9 V. */
const PER_PF = 9;
const BEAD_STEP = 7;

const clamp = (value: unknown, min: number, max: number, or: number) =>
  Math.min(max, Math.max(min, Number(value) || or));

function read(p: PartProps) {
  const dielectric: Dielectric =
    p.dielectric === 'papel' || p.dielectric === 'vidro' ? p.dielectric : 'ar';
  const gap = clamp(p.gap, 4, 16, 8);
  const side = clamp(p.side, 30, 50, 44);
  return { dielectric, gap, side, farads: plateCapacitance(side, gap, dielectric) };
}

export const meta: PartMeta = {
  id: 'capacitor-plates',
  label: 'Capacitor de placas',
  category: 'passivos',
  summary:
    'Duas placas de metal, um isolante no meio e uma bateria: os elétrons saem de uma placa e se juntam na outra, sempre pelos fios.',
  defaults: { connected: true, gap: 8, side: 44, dielectric: 'ar' },
  controls: {
    connected: { kind: 'toggle', label: 'Bateria ligada' },
    gap: {
      kind: 'number',
      label: 'Distância entre as placas',
      min: 4,
      max: 16,
      step: 1,
      unit: 'mm',
    },
    side: { kind: 'number', label: 'Lado das placas', min: 30, max: 50, step: 2, unit: 'mm' },
    dielectric: {
      kind: 'select',
      label: 'Isolante',
      options: Object.entries(DIELECTRICS).map(([value, d]) => ({ value, label: d.label })),
    },
  },
  annotations: (p) => {
    const { gap, side } = read(p);
    return [
      {
        at: [-gap / 2 - PLATE_T, AXIS_Y + side / 2, 0],
        text: 'Placa positiva: faltam elétrons',
      },
      {
        at: [gap / 2 + PLATE_T, AXIS_Y + side / 2, 0],
        text: 'Placa negativa: sobram elétrons (azul)',
      },
      { at: [0, AXIS_Y, side / 2], text: 'Isolante: nenhum elétron atravessa' },
    ];
  },
  describe: (p) => {
    const { dielectric, gap, side, farads } = read(p);
    const set = `Placas de ${formatNumber(side)} por ${formatNumber(side)} mm, a ${formatNumber(gap)} mm uma da outra, com ${DIELECTRICS[dielectric].label.toLowerCase()} no meio: ${formatFarads(farads)}.`;
    return p.connected
      ? `${set} A bateria mantém 9 V entre elas, e a carga acompanha a capacitância.`
      : `${set} Sem a bateria, a carga não tem por onde sair, e quem muda é a tensão.`;
  },
  view: [0.85, 0.42, 1.05],
  stage: { margin: 1.02 },
  animated: true,
};

/** Evenly spread points in the unit square: the first n always cover it. */
const spread = (i: number): [number, number] => [
  (0.5 + (i + 1) * 0.7548776662) % 1,
  (0.5 + (i + 1) * 0.569840291) % 1,
];

export default function CapacitorPlates(props: CapacitorPlatesProps) {
  const p = { ...meta.defaults, ...props } as Required<CapacitorPlatesProps>;
  const { dielectric, gap, side, farads } = read(p as unknown as PartProps);
  const reduced = useReducedMotion();
  const { instant } = useView();
  const still = reduced || !!instant;
  const simple = useQuality((s) => s.level === 'baixa');
  const electrons = useRef<InstancedMesh>(null);
  const holes = useRef<InstancedMesh>(null);
  const beads = useRef<InstancedMesh>(null);
  const arrows = useRef<Group>(null);
  const battery = useRef<Group>(null);
  const [volts, setVolts] = useState(still ? VOLTS : 0);
  const state = useRef({
    /** Charge as picofarads × volts. */
    q: still ? farads * 1e12 * VOLTS : 0,
    flow: 0,
    away: p.connected ? 0 : 1,
    shown: 0,
  }).current;
  const dummy = useMemo(() => new Object3D(), []);

  const plus = useDisposable(
    () => merge([new BoxGeometry(0.5, 3.4, 0.9), new BoxGeometry(0.5, 0.9, 3.4)]),
    [],
  );

  const [left, right] = useMemo((): [Vec3[], Vec3[]] => {
    const out = gap / 2 + PLATE_T;
    const [x, , z] = BATTERY;
    const up = 59;
    return [
      [
        [-out, AXIS_Y, 0],
        [-24, AXIS_Y, 0],
        [-32, up, 14],
        [x + 6.35, up, z],
        [x + 6.35, 50, z],
      ],
      [
        [out, AXIS_Y, 0],
        [22, AXIS_Y, 0],
        [22, 5, -10],
        [10, 5, -30],
        [x - 14, 5, -22],
        [x - 22, 12, 6],
        [x - 18, up, z],
        [x - 6.35, up, z],
        [x - 6.35, 50, z],
      ],
    ];
  }, [gap]);

  const track = useMemo(() => {
    const curves = [roundedPath(left, 6), roundedPath(right, 6)];
    return curves.map((curve, k) => {
      const length = curve.getLength();
      return { curve, length, count: Math.floor(length / BEAD_STEP), out: k === 0 };
    });
  }, [left, right]);
  const beadCount = track[0]!.count + track[1]!.count;

  useLayoutEffect(() => {
    // Without motion (posters, reduced motion) the charge is already settled.
    if (still && p.connected) state.q = farads * 1e12 * VOLTS;
  }, [still, p.connected, farads, state]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const pf = farads * 1e12;
    const before = state.q;
    state.away = still ? Number(!p.connected) : damp(state.away, p.connected ? 0 : 1, 7, dt);
    if (p.connected && state.away < 0.05)
      state.q = still ? pf * VOLTS : damp(state.q, pf * VOLTS, 1.1, dt);
    state.flow += ((state.q - before) / VOLTS) * PER_PF * 1.6;
    battery.current?.position.set(BATTERY[0], 0, BATTERY[2] + state.away * AWAY);

    const drawn = Math.min(MAX, Math.round((state.q / VOLTS) * PER_PF));
    if (electrons.current && holes.current) {
      const reach = side - 5;
      for (let i = 0; i < drawn; i++) {
        const [u, v] = spread(i);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(1);
        dummy.position.set(gap / 2 - 0.5, AXIS_Y + (u - 0.5) * reach, (v - 0.5) * reach);
        dummy.updateMatrix();
        electrons.current.setMatrixAt(i, dummy.matrix);
        dummy.position.x = -gap / 2 + 0.15;
        dummy.updateMatrix();
        holes.current.setMatrixAt(i, dummy.matrix);
      }
      for (const mesh of [electrons.current, holes.current]) {
        mesh.count = drawn;
        mesh.instanceMatrix.needsUpdate = true;
      }
    }

    if (beads.current) {
      let n = 0;
      for (const { curve, count, out, length } of track) {
        for (let j = 0; j < count; j++) {
          // Electrons run from the + plate to the battery and from it to the − plate.
          const at = (((j + state.flow) % count) + count) % count;
          const t = (at * BEAD_STEP + 2) / length;
          curve.getPointAt(Math.min(1, out ? t : 1 - t), dummy.position);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.setScalar(1);
          dummy.updateMatrix();
          beads.current.setMatrixAt(n++, dummy.matrix);
        }
      }
      beads.current.instanceMatrix.needsUpdate = true;
    }

    const v = pf > 0 ? state.q / pf : 0;
    if (arrows.current) {
      // Field strength (V/mm) as the thickness of the arrows.
      const field = v / gap;
      arrows.current.visible = field > 0.04;
      const thick = Math.min(1.7, 0.45 + field * 0.6);
      for (const arrow of arrows.current.children) arrow.scale.set(1, thick, thick);
    }
    state.shown += dt;
    const text = Math.round(v * 10) / 10;
    if (text !== volts && (state.shown > 0.12 || still)) {
      state.shown = 0;
      setVolts(text);
    }
  });

  const slab = Math.max(1, gap - 1.4);
  const segments: [number, number] = simple ? [10, 8] : [20, 14];
  const shaft = Math.max(1, gap - 4.2);
  return (
    <group>
      <mesh position={[0, 1.5, 0]}>
        <boxGeometry args={[60, 3, 34]} />
        <Material preset="absBlack" color="#33363b" />
      </mesh>
      {[-1, 1].map((s) => (
        <group key={s} position={[s * (gap / 2 + PLATE_T / 2), 0, 0]}>
          <mesh position={[0, AXIS_Y, 0]}>
            <boxGeometry args={[PLATE_T, side, side]} />
            {s < 0 ? (
              <Material preset="brushedAluminum" />
            ) : (
              // Seen through, or it would hide the electrons on its inner face.
              <meshPhysicalMaterial
                color="#cfd6de"
                roughness={0.3}
                metalness={0.3}
                transparent
                opacity={0.3}
                depthWrite={false}
              />
            )}
          </mesh>
          <mesh position={[s * 2.4, (AXIS_Y - side / 2 + 12) / 2, 0]}>
            <boxGeometry args={[3.2, AXIS_Y - side / 2 + 12, 9]} />
            <Material preset="absWhite" />
          </mesh>
        </group>
      ))}

      {dielectric !== 'ar' && (
        <mesh position={[0, AXIS_Y, 0]}>
          <boxGeometry args={[slab, side + 4, side + 4]} />
          <meshPhysicalMaterial
            color={dielectric === 'papel' ? '#d9b77c' : '#bfe6df'}
            roughness={dielectric === 'papel' ? 0.85 : 0.08}
            transparent
            opacity={dielectric === 'papel' ? 0.42 : 0.28}
            depthWrite={false}
          />
        </mesh>
      )}

      <instancedMesh ref={electrons} args={[undefined, undefined, MAX]} frustumCulled={false}>
        <sphereGeometry args={[1.25, ...segments]} />
        <Material color="#2f8bff" roughness={0.25} clearcoat={0.6} />
      </instancedMesh>
      <instancedMesh ref={holes} args={[plus, undefined, MAX]} frustumCulled={false}>
        <Material color="#e03a2f" roughness={0.45} />
      </instancedMesh>

      <group ref={arrows} userData={{ noShadow: true }}>
        {[-1, 0, 1].flatMap((y) =>
          [-0.5, 0.5].map((z) => (
            <group
              key={`${y}${z}`}
              position={[0, AXIS_Y + y * side * 0.3, side * 0.5 + (z - 0.5) * side * 0.55]}
            >
              <mesh position={[-1.2, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.4, 0.4, shaft, 10]} />
                <Material color="#f0a020" roughness={0.5} />
              </mesh>
              <mesh position={[shaft / 2 - 0.2, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
                <coneGeometry args={[1.1, 2, 14]} />
                <Material color="#f0a020" roughness={0.5} />
              </mesh>
            </group>
          )),
        )}
      </group>

      <Wire points={left} radius={0.85} bend={6} material={{ preset: 'pvc', color: '#c4211b' }} />
      <Wire points={right} radius={0.85} bend={6} material={{ preset: 'pvc', color: '#1d1d20' }} />
      <instancedMesh
        key={beadCount}
        ref={beads}
        args={[undefined, undefined, beadCount]}
        frustumCulled={false}
        userData={{ noShadow: true }}
      >
        <sphereGeometry args={[1.35, ...segments]} />
        <Material color="#2f8bff" roughness={0.25} />
      </instancedMesh>

      <group ref={battery} position={BATTERY}>
        <Battery9v />
      </group>
      <Readout
        title="Tensão entre as placas"
        value={`${volts.toLocaleString('pt-BR', { minimumFractionDigits: 1 })} V`}
        position={[42, 0, 40]}
      />
    </group>
  );
}
