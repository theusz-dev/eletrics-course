/**
 * Three-pole contactor, 9 A in AC-3, DIN rail mounting, with one normally
 * open and one normally closed auxiliary contact. Outline typical of the
 * smallest 45 mm frame of the catalogues (45 wide, about 75 high and 80 to
 * 86 deep over the rail); terminal numbers from IEC 60947-4-1 and EN 50005.
 * Inside, the usual construction: E core with shading rings and the coil at
 * the back, the moving armature in front of it carrying the contact bridges,
 * and the return spring that pushes the carrier forward. Energizing the coil
 * pulls the carrier 4,5 mm towards the back: the main bridges and 13-14 close
 * and 21-22 opens. Internal sizes are proportions, not a manufacturer's.
 */
import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import type { Group, Mesh, MeshPhysicalMaterial } from 'three';
import { Anchor, Explode } from '../core/view';
import { Material } from '../materials/Material';
import { getNoiseTexture } from '../materials/textures';
import { roundedPath, tube } from '../shapes/geometry';
import type { PartAnnotation, PartMeta } from '../types';
import { HelixCurve, mergeAll, shellGeometry } from './_em-geometry';
import { useSmooth } from './_em-kit';
import {
  COLUMNS,
  DEVICE_W,
  mmText,
  moulded,
  Print,
  rodZ,
  slab,
  terminalScrew,
  wellPlate,
  type PrintLabel,
} from './_panel-kit';
import { useGeometrySet, useLaminationTexture, useTurnsTexture } from './_power-shared';

export interface ContactorProps {
  /** Coil energized: main contacts and 13-14 closed, 21-22 open. */
  energized?: boolean;
  /** Arc between the main contacts (while they open under load). */
  arc?: boolean;
  /** Coil voltage printed on the label (V AC). */
  coilVoltage?: number;
  /** Clear front housing that shows the contacts. */
  transparentCover?: boolean;
  /** Skips the mechanism when only the outside shows (panels). */
  shellOnly?: boolean;
}

/** Half height, depth and travel of the carrier (mm). */
export const CONTACTOR_HALF_H = 37;
export const CONTACTOR_DEPTH = 80;
const TRAVEL = 4.5;
const HW = DEVICE_W / 2;
/** Centre of the device along Z, so the part is centred on its origin. */
const Z0 = CONTACTOR_DEPTH / 2;
/** Rows of the terminals: power (and 13-14) at the back, coil and 21-22 in front. */
export const POWER_ROW = { y: 31.3, z: 45 };
export const FRONT_ROW = { y: 20.6, z: 58.5 };
const FRONT_X = 14;
/** Main contacts: height of the pads and Z of the closed contact. */
const PAD_Y = 10.5;
const PAD_Z = 46;

const coilVolts = (v: unknown) => {
  const n = Number(v);
  return n === 24 || n === 127 ? n : 220;
};

export const meta: PartMeta = {
  id: 'contactor',
  label: 'Contator',
  category: 'eletromecanicos',
  summary:
    'Contator de três polos para motores, com bobina, núcleo, contatos principais e contatos auxiliares 13-14 (NA) e 21-22 (NF).',
  defaults: { energized: false, arc: false, coilVoltage: 220, transparentCover: false },
  controls: {
    energized: { kind: 'toggle', label: 'Bobina energizada' },
    arc: { kind: 'toggle', label: 'Arco nos contatos principais' },
    coilVoltage: {
      kind: 'select',
      label: 'Tensão da bobina',
      options: [
        { value: 24, label: '24 V' },
        { value: 127, label: '127 V' },
        { value: 220, label: '220 V' },
      ],
    },
    transparentCover: { kind: 'toggle', label: 'Frente transparente' },
  },
  annotations: (p) => {
    const at: [number, number, number] = [0, 0, 0];
    const inside = p.transparentCover ? undefined : true;
    const notes: PartAnnotation[] = [
      { at, anchor: 'entrada', text: '1/L1, 3/L2 e 5/L3: entrada das três fases' },
      { at, anchor: 'saida', text: '2/T1, 4/T2 e 6/T3: saída para o motor' },
      { at, anchor: 'a1', text: 'A1 e A2: bobina', exploded: false },
      { at, anchor: 'na', text: '13-14: contato auxiliar NA', exploded: false },
      { at, anchor: 'nf', text: '21-22: contato auxiliar NF', exploded: false },
      {
        at,
        anchor: 'indicador',
        text: p.energized
          ? 'Indicador para dentro: contator atraído'
          : 'Indicador para fora: contator em repouso',
        exploded: false,
      },
      { at, anchor: 'ponte', text: 'Pontes móveis: ligam a entrada à saída', exploded: inside },
      { at, anchor: 'fixo', text: 'Contatos fixos com pastilhas de prata', exploded: inside },
      {
        at,
        anchor: 'armadura',
        text: 'Armadura: a bobina puxa esta parte do núcleo',
        exploded: true,
      },
      { at, anchor: 'mola', text: 'Molas de retorno: abrem os contatos', exploded: true },
      { at, anchor: 'bobina', text: 'Bobina (A1-A2)', exploded: true },
      { at, anchor: 'nucleo', text: 'Núcleo fixo em E, de chapas de aço', exploded: true },
      { at, anchor: 'espira', text: 'Espira de sombra: evita a trepidação em CA', exploded: true },
      { at, anchor: 'base', text: 'Base com encaixe para o trilho DIN', exploded: true },
    ];
    return notes;
  },
  explode: true,
  cutaway: true,
  cut: { normal: [-1, 0, 0], through: [COLUMNS[2], 0, 0] },
  describe: (p) => {
    const state = p.energized
      ? 'Bobina energizada: o porta-contatos foi puxado para dentro, os três contatos principais e o 13-14 estão fechados e o 21-22 está aberto.'
      : 'Bobina desligada: as molas seguram o porta-contatos para fora, os três contatos principais e o 13-14 estão abertos e o 21-22 está fechado.';
    return `Contator de três polos, 9 A em AC-3, com bobina de ${coilVolts(p.coilVoltage)} V em corrente alternada, para trilho DIN. ${state}${p.arc ? ' Há arco entre os contatos principais.' : ''}`;
  },
  view: [0.75, 0.5, 1.15],
};

const FRONT_COLOR = '#d3d6d6';
const BASE_COLOR = '#34373c';

/** E lamination stack: yoke from z0 to z1 and three legs up to `tip`. */
function eCore(z0: number, z1: number, tip: number) {
  const lo = Math.min(z1, tip);
  const hi = Math.max(z1, tip);
  return [
    slab(-8, 8, -17, 17, z0, z1),
    slab(-8, 8, -5, 5, lo, hi),
    slab(-8, 8, 12, 17, lo, hi),
    slab(-8, 8, -17, -12, lo, hi),
  ];
}

export default function Contactor(props: ContactorProps) {
  const p = { ...meta.defaults, ...props } as Required<ContactorProps>;
  const volts = coilVolts(p.coilVoltage);
  const inside = !p.shellOnly;
  const noise = getNoiseTexture();
  const lamColor = useLaminationTexture('color');
  const turns = useTurnsTexture('color', '#b4582c');
  const turnsBump = useTurnsTexture('bump');

  const geo = useGeometrySet(() => {
    // Rear housing: hooks over the 35 mm rail, floor, walls and vent ribs.
    const base = mergeAll([
      moulded(-HW, HW, 18, CONTACTOR_HALF_H, 0, 10),
      moulded(-HW, HW, -CONTACTOR_HALF_H, -18.4, 0, 10),
      slab(-HW + 1, HW - 1, -19, 19, 7.6, 9),
      slab(-HW + 3, HW - 3, 16.4, 18.5, 1.4, 3.4),
      moulded(-HW, -HW + 2, -CONTACTOR_HALF_H, CONTACTOR_HALF_H, 7.6, 39, 0.5),
      moulded(HW - 2, HW, -CONTACTOR_HALF_H, CONTACTOR_HALF_H, 7.6, 39, 0.5),
      moulded(-HW, HW, CONTACTOR_HALF_H - 2, CONTACTOR_HALF_H, 7.6, 39, 0.5),
      moulded(-HW, HW, -CONTACTOR_HALF_H, -CONTACTOR_HALF_H + 2, 7.6, 39, 0.5),
      ...[-1, 1].flatMap((s) =>
        [0, 1, 2, 3, 4].map((k) =>
          moulded(s * HW - 0.5, s * HW + 0.5, -20, 20, 15 + k * 4, 16.6 + k * 4, 0.3),
        ),
      ),
    ]);
    // Sliding foot that locks on the rail.
    const foot = mergeAll([
      moulded(-6, 6, -41.5, -17.2, 1, 4, 0.5),
      moulded(-6, 6, -41.5, -39.5, 1, 7, 0.5),
    ]);

    // Front housing: rows of screw wells, wire entries between ribs, chamber walls, nose.
    const front: ReturnType<typeof slab>[] = [];
    for (const s of [-1, 1]) {
      const y = (a: number, b: number) => (s > 0 ? [a, b] : [-b, -a]) as [number, number];
      const wells = COLUMNS.map((x) => ({ x, y: s * POWER_ROW.y, r: 3.7 }));
      front.push(wellPlate(-HW, HW, ...y(25.8, CONTACTOR_HALF_H), 49, 53, wells));
      for (const x of [-10.8, 0, 10.8])
        front.push(slab(x - 1.1, x + 1.1, ...y(9, CONTACTOR_HALF_H - 0.4), 39.5, 50));
      front.push(
        wellPlate(-HW, HW, ...y(13.5, 26), 62, 67, [
          { x: -FRONT_X, y: s * FRONT_ROW.y, r: 3.6 },
          { x: FRONT_X, y: s * FRONT_ROW.y, r: 3.6 },
        ]),
        // Walls between the two rows; the wire entries of A1/A2 and 21/22 stay open.
        slab(-8.5, 8.5, ...y(24.4, 26), 52.5, 63),
        ...[-21.6, -8, 8, 21.6].map((x) => slab(x - 0.9, x + 0.9, ...y(14, 25.9), 52.5, 63)),
        slab(-HW, HW, ...y(25.4, 26), 52.5, 54.4),
      );
    }
    for (const s of [-1, 1])
      front.push(
        moulded(s * HW - (s > 0 ? 2 : 0), s * HW + (s > 0 ? 0 : 2), -37, 37, 39, 53, 0.5),
        moulded(s * HW - (s > 0 ? 2 : 0), s * HW + (s > 0 ? 0 : 2), -26, 26, 52, 67, 0.5),
      );
    const nose = shellGeometry(DEVICE_W, 28, 28, 1.6, 1.6, 1.6);
    nose.rotateX(Math.PI / 2).translate(0, 0, 52);
    front.push(nose);
    const housing = mergeAll(front);

    // Terminals: screws with washers; strips and pads of the fixed contacts.
    const screws = [-1, 1].flatMap((s) => [
      ...COLUMNS.flatMap((x) => terminalScrew(x, s * POWER_ROW.y, POWER_ROW.z, 3)),
      ...[-FRONT_X, FRONT_X].flatMap((x) => terminalScrew(x, s * FRONT_ROW.y, FRONT_ROW.z, 2.8)),
    ]);
    const strips = [-1, 1].flatMap((s) => {
      const y = (a: number, b: number) => (s > 0 ? [a, b] : [-b, -a]) as [number, number];
      return [
        ...COLUMNS.map((x) => slab(x - 3, x + 3, ...y(8.4, 35), PAD_Z - 3, PAD_Z - 1.4)),
        // 21-22: the fixed pads face backwards, in front of the bridge.
        slab(FRONT_X - 2, FRONT_X + 2, ...y(5.6, 25), 57, 58.4),
        // Coil: from the A1/A2 screws back to the bobbin posts.
        slab(-FRONT_X - 2, -FRONT_X + 2, ...y(17, 25), 57, 58.4),
        slab(-19.8, -18.8, ...y(17, 20), 30, 58),
        slab(-19.8, -14, ...y(17, 20), 57, 58.4),
      ];
    });
    const pads = [-1, 1].flatMap((s) => [
      ...COLUMNS.map((x) => rodZ(2.3, x, s * PAD_Y, PAD_Z - 1.5, PAD_Z, 20)),
      rodZ(1.6, FRONT_X, s * 7.6, 56, 57.1, 18),
    ]);

    // Moving contacts, their springs and the carrier (drawn attracted; at rest it is +TRAVEL).
    const bridges = [
      ...COLUMNS.map((x) => slab(x - 2.6, x + 2.6, -13, 13, PAD_Z + 1.2, PAD_Z + 2.4)),
      slab(FRONT_X - 1.8, FRONT_X + 1.8, -9.4, 9.4, 50.4, 51.4),
    ];
    const bridgePads = [-1, 1].flatMap((s) => [
      ...COLUMNS.map((x) => rodZ(2, x, s * PAD_Y, PAD_Z, PAD_Z + 1.3, 20)),
      rodZ(1.5, FRONT_X, s * 7.6, 51.3, 56 - TRAVEL + 0.02, 18),
    ]);
    const springs = COLUMNS.map((x) =>
      tube(new HelixCurve(1.7, 4.2, 4, 0), 0.24, { radial: 6, segments: 70 })
        .rotateX(Math.PI / 2)
        .translate(x, 0, PAD_Z + 2.4),
    );
    const carrier = mergeAll([
      moulded(-20, 20, -5, 5, 35, 41.5),
      ...COLUMNS.flatMap((x) => [
        slab(x - 4, x - 2.9, -3.4, 3.4, 41, 53),
        slab(x + 2.9, x + 4, -3.4, 3.4, 41, 53),
      ]),
      moulded(-20, 20, -3.6, 3.6, 53, 56),
      moulded(-5, 5, -5, 5, 55.5, 76.4, 0.4),
      moulded(-4.4, 4.4, -4.4, 4.4, 75, CONTACTOR_DEPTH + 0.3 - 0.9, 0.5),
    ]);
    const armature = mergeAll(eCore(30, 35, 22.05));

    const core = mergeAll(eCore(13, 9, 21.95));
    const shading = mergeAll(
      [-1, 1].map((s) =>
        tube(
          roundedPath(
            [
              [-8.4, s * 14.3, 21.5],
              [8.4, s * 14.3, 21.5],
              [8.4, s * 17.4, 21.5],
              [-8.4, s * 17.4, 21.5],
              [-8.4, s * 14.3, 21.5],
            ],
            0.6,
          ),
          0.75,
          { radial: 8 },
        ),
      ),
    );
    const ring = (z0: number, z1: number, x: number, y: number) => [
      slab(-x, x, 5.3, y, z0, z1),
      slab(-x, x, -y, -5.3, z0, z1),
      slab(8.3, x, -5.4, 5.4, z0, z1),
      slab(-x, -8.3, -5.4, 5.4, z0, z1),
    ];
    const bobbin = mergeAll([
      ...ring(13.4, 14.8, 16, 11.7),
      ...ring(28.2, 29.6, 16, 11.7),
      ...ring(14, 29, 9.4, 6.4),
      slab(-20, -15.5, 15, 21, 27, 30),
      slab(-20, -15.5, -21, -15, 27, 30),
      slab(-16.5, -15.5, -21, 21, 28.2, 29.6),
    ]);
    const winding = mergeAll([
      moulded(-14.8, 14.8, 5.6, 11.2, 14.8, 28.2, 1.6),
      moulded(-14.8, 14.8, -11.2, -5.6, 14.8, 28.2, 1.6),
      moulded(8.6, 14.8, -8, 8, 14.8, 28.2, 1.6),
      moulded(-14.8, -8.6, -8, 8, 14.8, 28.2, 1.6),
    ]);
    // Planar UVs along Z: the turns run around the coil.
    const uv = winding.attributes.uv!;
    const pos = winding.attributes.position!;
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, (pos.getX(i) + pos.getY(i)) / 20, (pos.getZ(i) - 14.8) / 4);
    const returnSpring = tube(new HelixCurve(2.4, 1, 6, 0), 0.32, { radial: 6, segments: 110 });
    returnSpring.rotateX(Math.PI / 2);

    // Arc: two short jagged paths per main pole, in the open gap.
    const arcs = mergeAll(
      COLUMNS.slice(0, 3).flatMap((x) =>
        [-1, 1].map((s) =>
          tube(
            roundedPath(
              [
                [x, s * PAD_Y, PAD_Z],
                [x + 0.6, s * (PAD_Y + 2.2), PAD_Z + 1.2],
                [x - 0.5, s * (PAD_Y + 3.2), PAD_Z + 2.6],
                [x, s * PAD_Y, PAD_Z + TRAVEL],
              ],
              0.5,
            ),
            0.45,
            { radial: 6 },
          ),
        ),
      ),
    );
    return {
      base,
      foot,
      housing,
      screws: mergeAll(screws),
      strips: mergeAll(strips),
      pads: mergeAll(pads),
      bridges: mergeAll(bridges),
      bridgePads: mergeAll(bridgePads),
      springs: mergeAll(springs),
      carrier,
      armature,
      core,
      shading,
      bobbin,
      winding,
      returnSpring,
      arcs,
    };
  }, []);

  const moving = useRef<Group>(null);
  const springA = useRef<Group>(null);
  useSmooth(
    [p.energized ? 0 : 1],
    ([open]) => {
      if (moving.current) moving.current.position.z = open! * TRAVEL;
      // From the bobbin flange (29,6) to the back of the carrier (35 + travel).
      if (springA.current) springA.current.scale.z = 5.4 + open! * TRAVEL;
    },
    24,
  );
  const arcRef = useRef<Mesh>(null);
  useFrame(({ clock, invalidate }) => {
    if (!arcRef.current || !p.arc) return;
    (arcRef.current.material as MeshPhysicalMaterial).emissiveIntensity =
      90 + 50 * Math.sin(clock.elapsedTime * 47);
    invalidate();
  });

  const labels: PrintLabel[] = [
    ...(['1/L1', '3/L2', '5/L3', '13 NA'] as const).map((text, i) => ({
      text,
      at: [COLUMNS[i]!, 26.9, 53.05] as [number, number, number],
      w: 9.6,
      h: 2,
    })),
    ...(['2/T1', '4/T2', '6/T3', '14 NA'] as const).map((text, i) => ({
      text,
      at: [COLUMNS[i]!, -26.9, 53.05] as [number, number, number],
      w: 9.6,
      h: 2,
    })),
    { text: 'A1', at: [-FRONT_X, 15.6, 67.05], w: 8, h: 2.6 },
    { text: '21 NF', at: [FRONT_X, 15.6, 67.05], w: 10, h: 2.6 },
    { text: 'A2', at: [-FRONT_X, -15.6, 67.05], w: 8, h: 2.6 },
    { text: '22 NF', at: [FRONT_X, -15.6, 67.05], w: 10, h: 2.6 },
    {
      at: [0, 20, 67.05],
      w: 14,
      h: 9,
      draw: (ctx, w, h) => {
        mmText(ctx, `${volts} V~`, w / 2, h * 0.34, 3.3);
        mmText(ctx, '50/60 Hz', w / 2, h * 0.74, 2.3);
      },
    },
    {
      at: [0, 8.4, 80.05],
      w: 38,
      h: 6.4,
      background: '#f4f4f0',
      draw: (ctx, w, h) => {
        mmText(ctx, 'CONTATOR 3P', 1.4, h * 0.32, 2.7, 'left', 800);
        mmText(ctx, 'AC-3 9 A · 220/380 V', 1.4, h * 0.74, 2, 'left', 600);
        mmText(ctx, 'K1', w - 5, h * 0.52, 4.6, 'center', 800);
      },
    },
    {
      // Circuit diagram: coil, three mains, 13-14 and 21-22.
      at: [0, -8.6, 80.05],
      w: 38,
      h: 6.6,
      draw: (ctx) => {
        ctx.lineWidth = 0.28;
        ctx.strokeRect(2, 1.9, 3.6, 2.6);
        ctx.beginPath();
        ctx.moveTo(3.8, 0.3);
        ctx.lineTo(3.8, 1.9);
        ctx.moveTo(3.8, 4.5);
        ctx.lineTo(3.8, 6.2);
        [11, 16, 21, 28].forEach((x) => {
          ctx.moveTo(x, 0.3);
          ctx.lineTo(x, 2);
          ctx.moveTo(x - 1.5, 2.2);
          ctx.lineTo(x, 4.4);
          ctx.lineTo(x, 6.2);
        });
        ctx.moveTo(34, 0.3);
        ctx.lineTo(34, 2.2);
        ctx.lineTo(35.4, 2.2);
        ctx.moveTo(35.2, 1.6);
        ctx.lineTo(34, 4.4);
        ctx.lineTo(34, 6.2);
        ctx.stroke();
        ctx.setLineDash([0.7, 0.5]);
        ctx.beginPath();
        ctx.moveTo(5.6, 3.2);
        ctx.lineTo(34.4, 3.2);
        ctx.stroke();
      },
    },
  ];

  const silver = { color: '#dcdad2', metalness: 1, roughness: 0.28 };
  const steel = (
    <Material
      preset="siliconSteel"
      color="#c3c7cb"
      map={lamColor}
      roughness={0.45}
      clip
      cutColor="#7b8086"
    />
  );

  return (
    <group position={[0, CONTACTOR_HALF_H, -Z0]}>
      {/* Front housing (arc chambers and terminal wells). */}
      <Explode offset={[0, 0, 112]}>
        <mesh geometry={geo.housing}>
          {p.transparentCover ? (
            <Material preset="polycarbonate" clip thickness={1} cutColor="#c9d4e4" />
          ) : (
            <Material
              color={FRONT_COLOR}
              roughness={0.52}
              roughnessMap={noise}
              clip
              cutColor="#a9adad"
            />
          )}
        </mesh>
        <Print labels={labels} name={`contator|${volts}`} clip />
        <Anchor name="indicador" position={[2, 2, CONTACTOR_DEPTH + 1]} />
        <Anchor name="a1" position={[-FRONT_X, 24, 67]} />
        <Anchor name="nf" position={[FRONT_X, 24, 67]} />
        <Anchor name="na" position={[COLUMNS[3], 36, 53]} />
      </Explode>

      {/* Fixed contacts and terminals. */}
      <Explode offset={[0, 0, 72]} delay={0.08}>
        <mesh geometry={geo.screws}>
          <Material preset="zinc" color="#d3d2c6" roughness={0.3} clip cutColor="#8c8c84" />
        </mesh>
        <mesh geometry={geo.strips}>
          <Material preset="copper" roughness={0.3} clip cutColor="#b8714c" />
        </mesh>
        {inside && (
          <mesh geometry={geo.pads}>
            <Material {...silver} clip cutColor="#9d9b94" />
          </mesh>
        )}
        <Anchor name="entrada" position={[COLUMNS[0], 35, 47]} />
        <Anchor name="saida" position={[COLUMNS[0], -35, 47]} />
        <Anchor name="fixo" position={[COLUMNS[2], PAD_Y, PAD_Z]} />
      </Explode>

      {/* Carrier with the moving bridges and the armature. */}
      <Explode offset={[0, 0, 34]} delay={0.16}>
        <group ref={moving}>
          <mesh geometry={geo.carrier}>
            <Material color="#26282c" roughness={0.55} clip cutColor="#4a4d53" />
          </mesh>
          {inside && (
            <>
              <mesh geometry={geo.bridges}>
                <Material
                  preset="copper"
                  color="#e0a06f"
                  roughness={0.26}
                  clip
                  cutColor="#b8714c"
                />
              </mesh>
              <mesh geometry={geo.bridgePads}>
                <Material {...silver} clip cutColor="#9d9b94" />
              </mesh>
              <mesh geometry={geo.springs}>
                <Material preset="steel" color="#c5c8cb" roughness={0.28} clip />
              </mesh>
              <mesh geometry={geo.armature}>{steel}</mesh>
            </>
          )}
          <Anchor name="ponte" position={[COLUMNS[2], 6, PAD_Z + 2.5]} />
          <Anchor name="armadura" position={[8, 15, 32]} />
        </group>
      </Explode>
      {inside && (
        <mesh ref={arcRef} geometry={geo.arcs} visible={p.arc}>
          <Material color="#d9ecff" emissive="#8fc4ff" emissiveIntensity={110} toneMapped={false} />
        </mesh>
      )}

      {/* Return springs, coil. */}
      {inside && (
        <Explode offset={[0, 0, 6]} delay={0.24}>
          <group ref={springA} position={[0, 0, 29.6]}>
            {[-12.4, 12.4].map((x) => (
              <mesh key={x} geometry={geo.returnSpring} position={[x, 0, 0]}>
                <Material preset="steel" color="#c5c8cb" roughness={0.28} clip />
              </mesh>
            ))}
          </group>
          <Anchor name="mola" position={[12.4, 2.4, 35]} />
          <mesh geometry={geo.bobbin}>
            <Material preset="nylonNatural" color="#e9e4d4" clip cutColor="#c9c2ac" />
          </mesh>
          <mesh geometry={geo.winding}>
            <Material
              preset="magnetWire"
              color="#ffffff"
              map={turns}
              bumpMap={turnsBump}
              bumpScale={0.5}
              clip
              cutColor="#a8562e"
            />
          </mesh>
          <Anchor name="bobina" position={[14.8, 6, 21]} />
        </Explode>
      )}

      {/* Fixed core with the shading rings. */}
      {inside && (
        <Explode offset={[0, 0, -26]} delay={0.3}>
          <mesh geometry={geo.core}>{steel}</mesh>
          <mesh geometry={geo.shading}>
            <Material preset="copper" roughness={0.3} clip cutColor="#b8714c" />
          </mesh>
          <Anchor name="nucleo" position={[8, -15, 14]} />
          <Anchor name="espira" position={[8.4, 16, 21.6]} />
        </Explode>
      )}

      {/* Rear housing. */}
      <Explode offset={[0, 0, -62]} delay={0.36}>
        <mesh geometry={geo.base}>
          <Material
            color={BASE_COLOR}
            roughness={0.6}
            roughnessMap={noise}
            clip
            cutColor="#5a5e65"
          />
        </mesh>
        <mesh geometry={geo.foot}>
          <Material color="#1e1f22" roughness={0.5} clip />
        </mesh>
        <Anchor name="base" position={[HW, 28, 24]} />
      </Explode>
    </group>
  );
}
