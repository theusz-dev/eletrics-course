/**
 * Coil-on-plug ignition coil with its spark plug. From the bottom up: spark
 * plug (ground electrode, centre electrode, M14 thread, gasket, hex, ribbed
 * ceramic insulator, terminal), rubber boot with its contact spring,
 * secondary winding over the primary winding and the laminated core, plastic
 * housing and the three-way connector. Typical proportions of a small petrol
 * engine, not a specific model. Vertical axis, plug tip at the bottom.
 */
import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import {
  BoxGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector3,
  type Mesh,
} from 'three';
import { useReducedMotion } from '../core/motion';
import { Anchor, Explode } from '../core/view';
import { Material } from '../materials/Material';
import type { PartAnnotation, PartMeta } from '../types';
import { helixPoints, lathe, merge, useGeometrySet, useTurnsTexture } from './_power-shared';

export interface IgnitionCoilProps {
  /** Shows the spark jumping across the plug gap. */
  spark?: boolean;
}

export const meta: PartMeta = {
  id: 'ignition-coil',
  label: 'Bobina de ignição e vela',
  category: 'energia',
  summary:
    'Bobina individual montada sobre a vela: conector, núcleo, enrolamentos primário e secundário, capuz de borracha e a vela de ignição com seus eletrodos.',
  defaults: { spark: false },
  controls: { spark: { kind: 'toggle', label: 'Faísca' } },
  annotations: [
    { at: [30, 196, 0], text: 'Conector: +12 V, comando e massa', exploded: false },
    { at: [10, 130, 8], text: 'Bobina, encaixada direto na vela', exploded: false },
    { at: [0, 0, 0], text: 'Núcleo de chapas de ferro', anchor: 'core', exploded: true },
    {
      at: [0, 0, 0],
      text: 'Primário: poucas voltas, fio grosso',
      anchor: 'primary',
      exploded: true,
    },
    {
      at: [0, 0, 0],
      text: 'Secundário: milhares de voltas, fio fino',
      anchor: 'secondary',
      exploded: true,
    },
    { at: [0, 0, 0], text: 'Capuz isolante com mola de contato', anchor: 'boot', exploded: true },
    { at: [0, 0, 0], text: 'Isolador de cerâmica', anchor: 'ceramic' },
    { at: [0, 0, 0], text: 'Rosca no cabeçote: é a massa', anchor: 'thread' },
    { at: [0, 0, 0], text: 'Folga entre os eletrodos: a faísca salta aqui', anchor: 'gap' },
  ] satisfies PartAnnotation[],
  explode: true,
  animated: (p) => Boolean(p.spark),
  describe: (p) =>
    `Bobina de ignição individual sobre uma vela de ignição: conector no topo, corpo plástico com núcleo de ferro e dois enrolamentos de cobre, capuz de borracha com mola e vela com isolador de cerâmica, sextavado, rosca e dois eletrodos separados por uma pequena folga.${
      p.spark ? ' Uma faísca salta entre os eletrodos (animação bem mais lenta que a real).' : ''
    }`,
  view: [0.8, 0.35, 1.3],
};

/** Helix around the Y axis from y0 up, as a tube. */
function winding(radius: number, wire: number, y0: number, height: number) {
  const turns = Math.round(height / (wire * 2.2));
  const points = helixPoints(radius, height / turns, turns, { steps: 14 }).map(
    ([x, y, z]) => new Vector3(x, y, z),
  );
  const curve = new CatmullRomCurve3(points);
  return new TubeGeometry(curve, turns * 28, wire, 7).translate(0, y0, 0);
}

export default function IgnitionCoil(props: IgnitionCoilProps) {
  const p = { ...meta.defaults, ...props } as Required<IgnitionCoilProps>;
  const spark = useRef<Mesh>(null);
  const reduced = useReducedMotion();
  const turns = useTurnsTexture('color');
  useFrame(({ clock }) => {
    if (!spark.current) return;
    spark.current.visible = Boolean(p.spark) && (reduced || clock.elapsedTime % 0.8 < 0.3);
  });

  const geo = useGeometrySet(() => {
    const thread: [number, number][] = [
      [0, 6],
      [6, 6],
    ];
    for (let y = 6; y < 24; y += 1.6) thread.push([6, y], [7, y + 0.8]);
    thread.push([6, 24], [9.5, 24], [9.5, 27], [0, 27]);
    const shell = merge([
      lathe(thread, 40),
      new CylinderGeometry(9.5, 9.5, 12, 6).translate(0, 33, 0),
      lathe(
        [
          [0, 39],
          [8, 39],
          [8, 43],
          [6.5, 45],
          [0, 45],
        ],
        40,
      ),
    ]);
    const ribs: [number, number][] = [
      [0, 45],
      [5.5, 45],
    ];
    for (let y = 50; y < 70; y += 5) ribs.push([5.2, y], [4.2, y + 2], [5.2, y + 4]);
    ribs.push([4.5, 72], [3, 74], [0, 74]);
    const ceramic = merge([
      lathe(ribs, 40),
      lathe(
        [
          [0, 2.5],
          [2, 2.5],
          [3.5, 6],
          [0, 6],
        ],
        32,
      ),
    ]);
    const electrodes = merge([
      new CylinderGeometry(1.2, 1.2, 4, 16).translate(0, 1.6, 0),
      // Ground electrode: up from the rim of the shell and bent under the centre one.
      new BoxGeometry(2, 9, 2.8).translate(5.5, 1.5, 0),
      new BoxGeometry(6.5, 2, 2.8).translate(2.2, -2, 0),
      new CylinderGeometry(2.2, 3, 8, 20).translate(0, 78, 0),
    ]);
    const boot = lathe(
      [
        [6, 62],
        [9, 62],
        [10, 66],
        [9, 70],
        [9, 96],
        [11, 100],
        [6, 100],
        [6, 62],
      ],
      40,
    );
    const spring = winding(3.2, 0.7, 80, 22);
    const core = new BoxGeometry(7, 62, 7).translate(0, 133, 0);
    const primary = winding(7, 1, 106, 54);
    const secondary = new CylinderGeometry(11.5, 11.5, 50, 48).translate(0, 133, 0);
    const housing = lathe(
      [
        [14, 100],
        [16, 103],
        [16, 165],
        [14, 168],
        [14, 100],
      ],
      48,
    );
    const head = merge([
      new BoxGeometry(38, 20, 30).translate(3, 178, 0),
      new BoxGeometry(18, 14, 18).translate(30, 180, 0),
      new BoxGeometry(16, 5, 10).translate(-22, 174, 0),
    ]);
    const pins = merge([-5, 0, 5].map((z) => new BoxGeometry(8, 2, 1.6).translate(42, 180, z)));
    const eye = new TorusGeometry(4, 1.4, 10, 24).rotateX(Math.PI / 2).translate(-27, 174, 0);
    // Zigzag path of the spark across the gap.
    const bolt = new CatmullRomCurve3(
      [
        [0, -0.4, 0],
        [0.7, -0.6, 0.2],
        [-0.5, -0.8, -0.2],
        [0.1, -1, 0],
      ].map(([x, y, z]) => new Vector3(x, y, z)),
    );
    const arc = new TubeGeometry(bolt, 16, 0.35, 6);
    return {
      shell,
      ceramic,
      electrodes,
      boot,
      spring,
      core,
      primary,
      secondary,
      housing,
      head,
      pins,
      eye,
      arc,
    };
  }, []);

  return (
    <group position={[0, 4, 0]}>
      <mesh geometry={geo.shell}>
        <Material preset="nickel" />
      </mesh>
      <mesh geometry={geo.ceramic}>
        <Material preset="ceramicWhite" />
      </mesh>
      <mesh geometry={geo.electrodes}>
        <Material preset="steel" />
      </mesh>
      <mesh ref={spark} geometry={geo.arc} visible={false}>
        <meshBasicMaterial color="#9fd4ff" toneMapped={false} />
      </mesh>
      <Anchor name="ceramic" position={[-5, 56, 0]} />
      <Anchor name="thread" position={[-7, 14, 0]} />
      <Anchor name="gap" position={[0, -1, 3]} />

      <Explode offset={[0, 40, 0]}>
        <mesh geometry={geo.boot}>
          <Material preset="rubber" />
        </mesh>
        <mesh geometry={geo.spring}>
          <Material preset="steel" />
        </mesh>
        <Anchor name="boot" position={[-9, 90, 0]} />
      </Explode>
      <Explode offset={[0, 80, 0]}>
        <mesh geometry={geo.core}>
          <Material preset="siliconSteel" />
        </mesh>
        <Anchor name="core" position={[0, 164, 4]} />
      </Explode>
      <Explode offset={[-50, 80, 0]}>
        <mesh geometry={geo.primary}>
          <Material preset="magnetWire" />
        </mesh>
        <Anchor name="primary" position={[-8, 125, 0]} />
      </Explode>
      <Explode offset={[50, 80, 0]}>
        <mesh geometry={geo.secondary}>
          <Material color="#ffffff" map={turns} metalness={0.5} roughness={0.45} />
        </mesh>
        <Anchor name="secondary" position={[12, 140, 0]} />
      </Explode>
      <Explode offset={[100, 80, 0]}>
        <mesh geometry={geo.housing}>
          <Material preset="pbtBlack" />
        </mesh>
      </Explode>
      <Explode offset={[0, 140, 0]}>
        <mesh geometry={geo.head}>
          <Material preset="absBlack" />
        </mesh>
        <mesh geometry={geo.pins}>
          <Material preset="brass" />
        </mesh>
        <mesh geometry={geo.eye}>
          <Material preset="steel" />
        </mesh>
      </Explode>
    </group>
  );
}
