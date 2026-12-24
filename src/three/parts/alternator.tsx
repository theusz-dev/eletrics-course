/**
 * Car alternator (claw-pole, about 90 A), as fitted to small four-cylinder
 * engines: Ø 128 mm aluminium end housings, about 170 mm long with the
 * pulley. From the pulley back: V-ribbed pulley, drive end housing with its
 * vent windows, stator (laminated ring with three-phase copper windings),
 * claw-pole rotor around its field coil, two slip rings, rear housing,
 * rectifier plates with six press-fit diodes, and the regulator with its two
 * carbon brushes. Typical proportions, not a specific model. The shaft lies
 * along X with the pulley on the +X side.
 */
import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import {
  BoxGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Path,
  Shape,
  TorusGeometry,
  type BufferGeometry,
  type Group,
} from 'three';
import { formatNumber } from '../core/format';
import { useReducedMotion } from '../core/motion';
import { Anchor, Explode } from '../core/view';
import { Material } from '../materials/Material';
import type { PartAnnotation, PartMeta } from '../types';
import { lathe, merge, useGeometrySet, useTurnsTexture } from './_power-shared';

export interface AlternatorProps {
  /** Engine-side speed of the alternator shaft (rpm); 0 = stopped. */
  rpm?: number;
}

const R = 64;
const AXIS_Y = R + 14;

export const meta: PartMeta = {
  id: 'alternator',
  label: 'Alternador',
  category: 'energia',
  summary:
    'Alternador de carro: polia, carcaças de alumínio, estator com três enrolamentos, rotor de garras, anéis, escovas com regulador e ponte de seis diodos.',
  defaults: { rpm: 0 },
  controls: {
    rpm: { kind: 'number', label: 'Rotação', min: 0, max: 6000, step: 100, unit: 'rpm' },
  },
  annotations: [
    { at: [78, AXIS_Y + 30, 0], text: 'Polia: movida pela correia do motor', exploded: false },
    { at: [-58, AXIS_Y + 48, 20], text: 'B+: cabo grosso até a bateria', exploded: false },
    { at: [0, 0, 0], text: 'Estator: três enrolamentos parados', anchor: 'stator', exploded: true },
    {
      at: [0, 0, 0],
      text: 'Rotor de garras: eletroímã que gira',
      anchor: 'rotor',
      exploded: true,
    },
    {
      at: [0, 0, 0],
      text: 'Anéis: levam a corrente ao rotor',
      anchor: 'rings',
      exploded: true,
    },
    {
      at: [0, 0, 0],
      text: 'Ponte retificadora: seis diodos',
      anchor: 'diodes',
      exploded: true,
    },
    {
      at: [0, 0, 0],
      text: 'Regulador com as duas escovas',
      anchor: 'regulator',
      exploded: true,
    },
  ] satisfies PartAnnotation[],
  explode: true,
  animated: (p) => Number(p.rpm) > 0,
  describe: (p) => {
    const rpm = Number(p.rpm) || 0;
    return `Alternador de carro com cerca de 128 mm de diâmetro: polia na frente, duas carcaças de alumínio com janelas de ventilação, estator com enrolamentos de cobre, rotor de garras com bobina de campo, dois anéis coletores, regulador com escovas e ponte de seis diodos atrás.${
      rpm > 0 ? ` Girando a ${formatNumber(rpm)} rpm (a animação é bem mais lenta).` : ' Parado.'
    }`;
  },
  view: [0.9, 0.6, 1.3],
};

/** Disc of radius r with a central hole and `n` rounded vent windows, along X. */
function ventedDisc(r: number, hole: number, n: number, depth: number): BufferGeometry {
  const shape = new Shape().absarc(0, 0, r, 0, Math.PI * 2, false);
  shape.holes.push(new Path().absarc(0, 0, hole, 0, Math.PI * 2, true));
  const inner = r * 0.45;
  const outer = r * 0.82;
  const half = (Math.PI / n) * 0.62;
  for (let k = 0; k < n; k++) {
    const a = (k * 2 * Math.PI) / n;
    const w = new Path();
    w.absarc(0, 0, outer, a - half, a + half, false);
    w.absarc(0, 0, inner, a + half, a - half, true);
    w.closePath();
    shape.holes.push(w);
  }
  return new ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSize: 0.8,
    bevelThickness: 0.8,
    bevelSegments: 2,
    curveSegments: 24,
  }).rotateY(Math.PI / 2);
}

/** A tube (ring wall) along X from x0 to x1. */
function wall(rOut: number, rIn: number, x0: number, x1: number): BufferGeometry {
  return lathe(
    [
      [rIn, 0],
      [rOut - 1.2, 0],
      [rOut, 1.2],
      [rOut, x1 - x0 - 1.2],
      [rOut - 1.2, x1 - x0],
      [rIn, x1 - x0],
      [rIn, 0],
    ],
    64,
  )
    .rotateZ(-Math.PI / 2)
    .translate(x0, 0, 0);
}

/** Six claws of one rotor half: tapered fingers reaching over the field coil. */
function claws(side: 1 | -1): BufferGeometry {
  const parts: BufferGeometry[] = [wall(40, 9, side > 0 ? 17 : -25, side > 0 ? 25 : -17)];
  for (let k = 0; k < 6; k++) {
    const finger = new Shape();
    finger.moveTo(17, -10);
    finger.lineTo(-14, -3.5);
    finger.lineTo(-14, 3.5);
    finger.lineTo(17, 10);
    finger.closePath();
    const g = new ExtrudeGeometry(finger, {
      depth: 6,
      bevelEnabled: true,
      bevelSize: 0.7,
      bevelThickness: 0.7,
      bevelSegments: 1,
    })
      .rotateX(Math.PI / 2)
      .scale(side, 1, 1)
      .translate(0, 41, 0)
      .rotateX((k * Math.PI) / 3 + (side > 0 ? 0 : Math.PI / 6));
    parts.push(g);
  }
  return merge(parts);
}

export default function Alternator(props: AlternatorProps) {
  const p = { ...meta.defaults, ...props } as Required<AlternatorProps>;
  const turns = useTurnsTexture('color');
  const rotor = useRef<Group>(null);
  const reduced = useReducedMotion();
  useFrame((_, dt) => {
    const rpm = Number(p.rpm) || 0;
    if (!rotor.current || rpm <= 0 || reduced) return;
    // Shown slowly: the real speed would only strobe.
    rotor.current.rotation.x += Math.min(dt, 0.05) * 2 * Math.PI * (0.4 + rpm / 6000);
  });

  const geo = useGeometrySet(() => {
    const front = merge([
      ventedDisc(R, 14, 8, 6).translate(30, 0, 0),
      wall(R, R - 6, 14, 30),
      wall(18, 9, 36, 41),
    ]);
    const rear = merge([ventedDisc(R, 12, 8, 5).translate(-37, 0, 0), wall(R, R - 6, -32, -14)]);
    const ears = merge(
      [
        [36, -1],
        [-36, -1],
      ].map(([x]) => wall(11, 5.5, -8, 8).translate(x! * 0.62, -R - 5, 0)),
    );
    const pulleyProfile: [number, number][] = [
      [8.5, 0],
      [29, 0],
      [31, 2],
    ];
    for (let k = 0; k < 6; k++) {
      const y = 4 + k * 3.6;
      pulleyProfile.push([31, y], [27.5, y + 1.8], [31, y + 3.6]);
    }
    pulleyProfile.push([31, 28], [29, 30], [8.5, 30], [8.5, 0]);
    const pulley = lathe(pulleyProfile, 56)
      .rotateZ(-Math.PI / 2)
      .translate(47, 0, 0);
    const nut = new CylinderGeometry(10, 10, 7, 6).rotateZ(Math.PI / 2).translate(80, 0, 0);
    const shaft = new CylinderGeometry(8, 8, 140, 28).rotateZ(Math.PI / 2).translate(10, 0, 0);
    const laminations = wall(R - 0.5, 48, -14, 14);
    const coils: BufferGeometry[] = [];
    for (const x of [-16.5, 16.5]) {
      coils.push(new TorusGeometry(51, 5.5, 14, 72).rotateY(Math.PI / 2).translate(x, 0, 0));
    }
    for (let k = 0; k < 36; k++) {
      coils.push(new BoxGeometry(34, 4.5, 4).translate(0, 49.5, 0).rotateX((k * Math.PI) / 18));
    }
    const windings = merge(coils);
    const clawFront = claws(1);
    const clawRear = claws(-1);
    const field = wall(31, 12, -16, 16);
    const rings = merge([wall(11, 8, -52, -47), wall(11, 8, -44, -39)]);
    // Rectifier: two curved heat sinks with three diodes each.
    const sink = (r0: number, r1: number, x: number) => {
      const s = new Shape();
      s.absarc(0, 0, r1, Math.PI * 0.05, Math.PI * 0.95, false);
      s.absarc(0, 0, r0, Math.PI * 0.95, Math.PI * 0.05, true);
      s.closePath();
      return new ExtrudeGeometry(s, { depth: 3, bevelEnabled: false, curveSegments: 32 })
        .rotateY(Math.PI / 2)
        .translate(x, 0, 0);
    };
    const sinks = merge([sink(34, 57, -44), sink(20, 40, -50)]);
    const diodes = merge(
      [0.22, 0.5, 0.78].flatMap((f) =>
        [
          [50, -47],
          [28, -53],
        ].map(([r, x]) =>
          new CylinderGeometry(6.2, 6.2, 5, 20)
            .rotateZ(Math.PI / 2)
            .translate(x!, r! * Math.sin(Math.PI * f), -r! * Math.cos(Math.PI * f)),
        ),
      ),
    );
    const regulator = merge([
      new BoxGeometry(9, 22, 34).translate(-49, -27, 0),
      new BoxGeometry(14, 9, 12).translate(-45, -15, 0),
    ]);
    const brushes = merge([
      new BoxGeometry(4, 8, 7).translate(-49.5, -13, 0),
      new BoxGeometry(4, 8, 7).translate(-41.5, -13, 0),
    ]);
    const stud = merge([
      new CylinderGeometry(3, 3, 16, 16).rotateZ(Math.PI / 2).translate(-58, 46, 20),
      new CylinderGeometry(6, 6, 5, 6).rotateZ(Math.PI / 2).translate(-55, 46, 20),
    ]);
    return {
      front,
      rear,
      ears,
      pulley,
      nut,
      shaft,
      laminations,
      windings,
      clawFront,
      clawRear,
      field,
      rings,
      sinks,
      diodes,
      regulator,
      brushes,
      stud,
    };
  }, []);

  const alu = <Material preset="aluminum" color="#c9ccd1" roughness={0.55} />;

  return (
    <group position={[0, AXIS_Y, 0]}>
      <Explode offset={[95, 0, 0]}>
        <mesh geometry={geo.front}>{alu}</mesh>
      </Explode>
      <Explode offset={[150, 0, 0]}>
        <mesh geometry={geo.pulley}>
          <Material preset="steel" />
        </mesh>
        <mesh geometry={geo.nut}>
          <Material preset="nickel" />
        </mesh>
      </Explode>

      <mesh geometry={geo.laminations}>
        <Material preset="steel" color="#6f747c" roughness={0.6} />
      </mesh>
      <mesh geometry={geo.windings}>
        <Material preset="copper" color="#b4582c" roughness={0.45} />
      </mesh>
      <mesh geometry={geo.ears}>{alu}</mesh>
      <Anchor name="stator" position={[0, R, 8]} />

      <Explode offset={[0, 155, 0]}>
        <group ref={rotor}>
          <mesh geometry={geo.shaft}>
            <Material preset="steel" />
          </mesh>
          <mesh geometry={geo.clawFront}>
            <Material preset="steel" color="#8e939a" roughness={0.45} />
          </mesh>
          <mesh geometry={geo.clawRear}>
            <Material preset="steel" color="#8e939a" roughness={0.45} />
          </mesh>
          <mesh geometry={geo.field}>
            <Material color="#ffffff" map={turns} metalness={0.5} roughness={0.45} />
          </mesh>
          <mesh geometry={geo.rings}>
            <Material preset="copper" />
          </mesh>
        </group>
        <Anchor name="rotor" position={[0, 42, 6]} />
        <Anchor name="rings" position={[-46, 11, 0]} />
      </Explode>

      <Explode offset={[-80, 0, 0]}>
        <mesh geometry={geo.rear}>{alu}</mesh>
      </Explode>
      <Explode offset={[-145, 0, 0]}>
        <mesh geometry={geo.sinks}>
          <Material preset="aluminum" />
        </mesh>
        <mesh geometry={geo.diodes}>
          <Material preset="nickel" />
        </mesh>
        <mesh geometry={geo.stud}>
          <Material preset="brass" />
        </mesh>
        <Anchor name="diodes" position={[-48, 50, 0]} />
      </Explode>
      <Explode offset={[-175, -20, 0]}>
        <mesh geometry={geo.regulator}>
          <Material preset="absBlack" color="#1d1e21" roughness={0.55} />
        </mesh>
        <mesh geometry={geo.brushes}>
          <Material color="#3a3a3c" roughness={0.8} />
        </mesh>
        <Anchor name="regulator" position={[-49, -32, 18]} />
      </Explode>
    </group>
  );
}
