/**
 * Dry clothes iron, 127 V and 1.200 W, as sold in Brazil: aluminium soleplate
 * (240 × 115 mm) with the U-shaped tubular element cast into it, the
 * adjustable bimetal thermostat on top of the plate under the dial, the
 * thermal fuse clamped to the plate, a pilot lamp, the heat shield and the
 * plastic body with its handle. Sizes measured from typical irons; no brand.
 *
 * The simulation drives `temperature` (soleplate, °C), `power` (W), `pilot`
 * (0..1), `closed` (thermostat contact) and `blown` (thermal fuse).
 * `heatView` paints the hot metal in false colour, as a thermal camera would,
 * because metal at 200 °C looks just like cold metal: that is the danger.
 */
import { useRef } from 'react';
import { BufferGeometry, CylinderGeometry, Float32BufferAttribute, Shape, type Group } from 'three';
import { formatNumber } from '../core/format';
import { Anchor, Explode } from '../core/view';
import { emission, GlowSprite } from '../fx/glow';
import { Material } from '../materials/Material';
import { FONT_SANS, fitText, getNoiseTexture, useCanvasTexture } from '../materials/textures';
import { roundedPath, smoothPath, tube } from '../shapes/geometry';
import { useDisposable } from '../shapes/Wire';
import type { PartAnnotation, PartMeta, PartProps, Vec3 } from '../types';
import { extrudeUp, invertGeometry, mergeAll, roundedBox, screwHeadGeometry } from './_em-geometry';
import { Decal, useSmooth } from './_em-kit';
import { heatColor } from './_heat-color';
import { lathe } from './_power-shared';

export type Fabric = 'seda' | 'la' | 'algodao';

export interface ClothesIronProps {
  /** Soleplate temperature (°C). */
  temperature?: number;
  /** Power drawn by the element (W); it only changes the description. */
  power?: number;
  /** Pilot lamp brightness, 0..1. */
  pilot?: number;
  /** Thermostat contact closed. */
  closed?: boolean;
  /** Thermal fuse open. */
  blown?: boolean;
  /** Position of the dial. */
  dial?: Fabric;
  /** False-colour heat, as in a thermal camera. */
  heatView?: boolean;
}

const FABRICS: { value: Fabric; label: string; angle: number }[] = [
  { value: 'seda', label: 'Seda (120 °C)', angle: -60 },
  { value: 'la', label: 'Lã (160 °C)', angle: 0 },
  { value: 'algodao', label: 'Algodão (200 °C)', angle: 60 },
];

/** Plan of the soleplate: x from the heel to the tip, half-width at each x. */
const TIP = 122;
const HEEL = -112;
const HALF = 57;
const PLATE_H = 10;
const SHIELD_Y = 24;
const BODY_Y = 27;
const BODY_TOP = 66;
/** Thermostat stack, under the dial. */
const STAT_X = 2;
const FUSE: Vec3 = [-48, PLATE_H, 24];
const PILOT: Vec3 = [-80, 74, 0];

const resolve = (props: PartProps) => {
  const p = { ...meta.defaults, ...props };
  const dial = FABRICS.find((f) => f.value === p.dial) ?? FABRICS[2]!;
  return {
    temperature: Number(p.temperature) || 0,
    power: Number(p.power) || 0,
    pilot: Math.min(Math.max(Number(p.pilot) || 0, 0), 1),
    closed: p.closed !== false,
    blown: p.blown === true,
    dial,
    heatView: p.heatView === true,
  };
};

export const meta: PartMeta = {
  id: 'clothes-iron',
  label: 'Ferro de passar',
  category: 'saidas',
  summary:
    'Ferro de passar a seco: base de alumínio com a resistência embutida, termostato bimetálico, fusível térmico e lâmpada-piloto.',
  defaults: {
    temperature: 25,
    power: 0,
    pilot: 0,
    closed: true,
    blown: false,
    dial: 'algodao',
    heatView: false,
  },
  controls: {
    temperature: {
      kind: 'number',
      label: 'Temperatura da base',
      min: 25,
      max: 260,
      step: 5,
      unit: '°C',
    },
    heatView: { kind: 'toggle', label: 'Mostrar o calor em cores' },
    dial: {
      kind: 'select',
      label: 'Seletor',
      options: FABRICS.map(({ value, label }) => ({ value, label })),
    },
    closed: { kind: 'toggle', label: 'Contato do termostato fechado' },
    pilot: { kind: 'number', label: 'Lâmpada-piloto', min: 0, max: 1, step: 0.05 },
    blown: { kind: 'toggle', label: 'Fusível térmico aberto' },
  },
  annotations: (props) => {
    const p = resolve(props);
    const notes: PartAnnotation[] = [
      { at: [0, 0, 0], anchor: 'base', text: 'Base de alumínio: espalha e guarda o calor' },
      {
        at: [0, 0, 0],
        anchor: 'resistencia',
        text: 'Resistência blindada em U, fundida na base',
        exploded: true,
      },
      {
        at: [0, 0, 0],
        anchor: 'termostato',
        text: p.closed
          ? 'Termostato: lâmina bimetálica reta, contato fechado'
          : 'Termostato: a lâmina entortou com o calor e abriu o contato',
        exploded: true,
      },
      {
        at: [0, 0, 0],
        anchor: 'fusivel',
        text: p.blown
          ? 'Fusível térmico aberto: o ferro não aquece mais'
          : 'Fusível térmico: última proteção se o termostato colar',
        exploded: true,
      },
      {
        at: [0, 0, 0],
        anchor: 'seletor',
        text: 'Seletor: muda a temperatura em que o termostato abre',
      },
      {
        at: [0, 0, 0],
        anchor: 'piloto',
        text: 'Lâmpada-piloto: acesa enquanto a resistência recebe tensão',
      },
      {
        at: [0, 0, 0],
        anchor: 'cabo',
        text: 'Entrada do cabo: onde o fio mais rompe, de tanto dobrar',
      },
    ];
    return notes;
  },
  explode: true,
  cutaway: true,
  describe: (props) => {
    const p = resolve(props);
    const lamp = p.pilot > 0.1 ? 'acesa' : 'apagada';
    return `Ferro de passar com a base a ${formatNumber(Math.round(p.temperature))} °C, seletor em ${p.dial.label.split(' ')[0]!.toLowerCase()}, termostato com o contato ${p.closed ? 'fechado' : 'aberto'}, lâmpada-piloto ${lamp} e fusível térmico ${p.blown ? 'aberto' : 'inteiro'}.`;
  },
  view: [0.75, 0.62, 1.25],
};

/** Half-width of the outline at x (0 at the tip, rounded heel). */
function halfWidth(x: number): number {
  const t = Math.min(Math.max((TIP - x) / (TIP + 25), 0), 1);
  const nose = HALF * Math.pow(Math.sin((t * Math.PI) / 2), 0.78);
  const back = x < -25 ? 1 - 0.1 * ((-25 - x) / (-25 - HEEL)) ** 2 : 1;
  const heel = Math.min((x - HEEL) / 16, 1);
  return nose * back * Math.sqrt(Math.max(1 - (1 - heel) ** 2, 0) * 0.55 + 0.45 * heel ** 0.25);
}

/** Closed outline as [x, z], anticlockwise seen from above with z towards the camera. */
function outline(inset = 0, steps = 44): [number, number][] {
  const x0 = HEEL + inset;
  const x1 = TIP - inset * 1.9;
  const side: [number, number][] = [];
  for (let i = 0; i <= steps; i++) {
    // More points at both ends, where the outline turns.
    const u = (1 - Math.cos((Math.PI * i) / steps)) / 2;
    const x = x0 + (x1 - x0) * u;
    const full = HEEL + (TIP - HEEL) * u;
    side.push([x, halfWidth(full) * (1 - inset / HALF)]);
  }
  return [
    ...side,
    ...side
      .slice(1, -1)
      .reverse()
      .map(([x, z]) => [x, -z] as [number, number]),
  ];
}

const flatShape = (inset: number) => {
  const s = new Shape();
  outline(inset).forEach(([x, z], i) => (i === 0 ? s.moveTo(x, -z) : s.lineTo(x, -z)));
  s.closePath();
  return s;
};

/** Skin through the outline at several heights; the last ring closes on a flat top. */
function loft(rings: { y: number; inset: number; shift?: number }[]): BufferGeometry {
  const lines = rings.map((r) =>
    outline(r.inset).map(([x, z]) => [x + (r.shift ?? 0), z] as const),
  );
  const n = lines[0]!.length;
  const position: number[] = [];
  const index: number[] = [];
  rings.forEach((r, j) => lines[j]!.forEach(([x, z]) => position.push(x, r.y, z)));
  const last = rings.length - 1;
  for (let j = 0; j < last; j++)
    for (let i = 0; i < n; i++) {
      const a = j * n + i;
      const b = j * n + ((i + 1) % n);
      index.push(a, b, a + n, b, b + n, a + n);
    }
  const centre = position.length / 3;
  const top = rings[last]!;
  position.push((top.shift ?? 0) - 8, top.y, 0);
  for (let i = 0; i < n; i++) index.push(last * n + i, last * n + ((i + 1) % n), centre);
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(position, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

const BODY_RINGS = [
  { y: BODY_Y - 13, inset: 2 },
  { y: BODY_Y + 8, inset: 2.5 },
  { y: BODY_Y + 18, inset: 6 },
  { y: BODY_Y + 27, inset: 12 },
  { y: BODY_TOP - 6, inset: 19, shift: -3 },
  { y: BODY_TOP - 1.5, inset: 25, shift: -5 },
  { y: BODY_TOP, inset: 30, shift: -6 },
];

/** Centre line of the U-shaped element: heel → tip → heel. */
const ELEMENT: Vec3[] = [
  [-88, 30, 27],
  [-88, 13, 27],
  [-40, 13, 38],
  [20, 13, 33],
  [74, 13, 11],
  [86, 13, 0],
  [74, 13, -11],
  [20, 13, -33],
  [-40, 13, -38],
  [-88, 13, -27],
  [-88, 30, -27],
];

export default function ClothesIron(props: ClothesIronProps) {
  const p = resolve(props as PartProps);
  const noise = getNoiseTexture();
  const blade = useRef<Group>(null);
  const dial = useRef<Group>(null);

  useSmooth(
    [p.closed ? 0 : 1, (p.dial.angle * Math.PI) / 180],
    ([open = 0, angle = 0]) => {
      if (blade.current) blade.current.rotation.z = -0.11 * open;
      if (dial.current) dial.current.rotation.y = -angle;
    },
    10,
  );

  const plate = useDisposable(() => extrudeUp(flatShape(1.2), PLATE_H, 1.6), []);
  // Raised rib of the casting that wraps the element.
  const rib = useDisposable(() => {
    const path = smoothPath(
      ELEMENT.slice(1, -1).map(([x, , z]) => [x, 0, z] as Vec3),
      0.5,
    );
    const g = tube(path, 8.5, { radial: 16, segments: 120 });
    g.scale(1, 0.75, 1);
    g.translate(0, PLATE_H + 0.5, 0);
    return g;
  }, []);
  const element = useDisposable(
    () => tube(roundedPath(ELEMENT, 9), 3.6, { radial: 16, segments: 220 }),
    [],
  );
  const beads = useDisposable(
    () =>
      mergeAll([27, -27].map((z) => new CylinderGeometry(4.4, 4.4, 7, 24).translate(-88, 31, z))),
    [],
  );
  const pins = useDisposable(
    () =>
      mergeAll([27, -27].map((z) => new CylinderGeometry(1.5, 1.5, 9, 16).translate(-88, 38, z))),
    [],
  );
  const shield = useDisposable(() => extrudeUp(flatShape(7), 1.2, 0.3), []);
  const body = useDisposable(() => {
    const outer = loft(BODY_RINGS);
    const inner = invertGeometry(
      loft(
        BODY_RINGS.map((r) => ({
          ...r,
          y: r.y < BODY_Y ? r.y : r.y - 2.4,
          inset: r.inset + 2.4,
        })),
      ),
    );
    return mergeAll([outer, inner]);
  }, []);
  // A thin band between the body and the plate.
  const skirt = useDisposable(() => extrudeUp(flatShape(4), 3, 0.5), []);
  const handle = useDisposable(() => {
    const path = smoothPath(
      [
        [62, 50, 0],
        [66, 74, 0],
        [56, 100, 0],
        [26, 117, 0],
        [-26, 121, 0],
        [-66, 114, 0],
        [-88, 94, 0],
        [-90, 66, 0],
        [-84, 48, 0],
      ],
      0.5,
    );
    const g = tube(path, 13, { radial: 28, segments: 120 });
    g.scale(1, 1, 1.12);
    return g;
  }, []);
  const grip = useDisposable(() => {
    const path = smoothPath(
      [
        [34, 116, 0],
        [0, 121.5, 0],
        [-34, 122, 0],
        [-58, 118, 0],
      ],
      0.5,
    );
    const g = tube(path, 13.4, { radial: 28, segments: 60 });
    g.scale(1, 1, 1.13);
    return g;
  }, []);
  const dialGeometry = useDisposable(
    () =>
      lathe(
        [
          [0, 0],
          [21, 0],
          [23, 1.5],
          [23, 6],
          [21.5, 8],
          [0, 8.6],
        ],
        72,
      ),
    [],
  );
  const scale = useCanvasTexture(
    (ctx, w, h) => {
      ctx.translate(w / 2, h / 2);
      FABRICS.forEach((f, i) => {
        ctx.save();
        ctx.rotate((f.angle * Math.PI) / 180);
        ctx.fillStyle = '#f4f4f1';
        fitText(ctx, '•'.repeat(i + 1), 0, -h * 0.37, w * 0.3, h * 0.17, { weight: 800 });
        fitText(ctx, ['SEDA', 'LÃ', 'ALGODÃO'][i]!, 0, -h * 0.25, w * 0.3, h * 0.075, {
          weight: 700,
          family: FONT_SANS,
        });
        ctx.restore();
      });
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.beginPath();
      ctx.arc(0, 0, w * 0.1, 0, Math.PI * 2);
      ctx.fill();
    },
    'ferro-seletor',
    { width: 512, height: 512, fonts: [`700 40px ${FONT_SANS}`] },
  );
  const cord = useDisposable(
    () =>
      tube(
        smoothPath(
          [
            [-92, 88, 0],
            [-116, 96, 0],
            [-146, 92, 6],
            [-172, 62, 20],
            [-178, 24, 40],
            [-160, 4, 66],
            [-120, 3.6, 92],
            [-60, 3.6, 104],
          ],
          0.5,
        ),
        3.5,
        { radial: 12, segments: 160 },
      ),
    [],
  );
  // Ribbed strain relief where the cord leaves the handle.
  const boot = useDisposable(() => {
    const ribs = Array.from({ length: 7 }, (_, i) =>
      new CylinderGeometry(7.2 - i * 0.45, 7.4 - i * 0.45, 2.6, 28).translate(0, i * 4, 0),
    );
    return mergeAll([...ribs, new CylinderGeometry(4.4, 6.2, 28, 24).translate(0, 12, 0)]);
  }, []);
  const screw = useDisposable(() => screwHeadGeometry(3.4, 2.2, 'cruz'), []);
  const statBase = useDisposable(
    () =>
      mergeAll([
        roundedBox(16, 4, 14, 1.5).translate(-12, 0, 0),
        roundedBox(14, 3, 12, 1.5).translate(-12, 6.2, 0),
      ]),
    [],
  );
  const wires = useDisposable(
    () =>
      mergeAll([
        // Thermostat → thermal fuse → element → pilot, in fibreglass sleeve.
        tube(
          smoothPath(
            [
              [-18, 18, 5],
              [-28, 21, 14],
              [-34, 14.5, 22],
              [-37, 13, 24],
            ],
            0.5,
          ),
          1.4,
          { radial: 10 },
        ),
        tube(
          smoothPath(
            [
              [-59, 13, 24],
              [-68, 16, 24],
              [-80, 30, 26],
              [-88, 40, 27],
            ],
            0.5,
          ),
          1.4,
          { radial: 10 },
        ),
        tube(
          smoothPath(
            [
              [-88, 41, -27],
              [-86, 52, -16],
              [-82, 62, -5],
              [-84, 74, -3],
            ],
            0.5,
          ),
          1.4,
          { radial: 10 },
        ),
        tube(
          smoothPath(
            [
              [-18, 18, -5],
              [-40, 32, -14],
              [-66, 50, -8],
              [-86, 78, 3],
            ],
            0.5,
          ),
          1.4,
          { radial: 10 },
        ),
      ]),
    [],
  );

  const hot = p.heatView;
  const tint = heatColor(p.temperature);
  // The element runs hotter than the plate while it takes power.
  const elementTint = heatColor(p.temperature + (p.power > 1 ? 60 : 0));
  const plateMaterial = hot
    ? ({
        color: tint,
        metalness: 0.15,
        roughness: 0.55,
        emissive: tint,
        emissiveIntensity: 0.25,
      } as const)
    : ({ preset: 'brushedAluminum', roughnessMap: noise } as const);

  return (
    <group>
      {/* Soleplate with the element cast into its rib. */}
      <mesh geometry={plate}>
        <Material {...plateMaterial} clip cutColor={hot ? tint : '#a9acb0'} />
      </mesh>
      <mesh geometry={rib}>
        <Material {...plateMaterial} clip cutColor={hot ? tint : '#a9acb0'} />
      </mesh>
      <Anchor name="base" position={[92, 6, 22]} />
      <Explode offset={[0, 26, 0]}>
        <mesh geometry={element}>
          {hot ? (
            <Material
              color={elementTint}
              roughness={0.5}
              metalness={0.1}
              emissive={elementTint}
              emissiveIntensity={0.35}
            />
          ) : (
            <Material preset="steel" color="#7c756c" roughness={0.5} />
          )}
        </mesh>
        <mesh geometry={beads}>
          <Material preset="ceramicWhite" />
        </mesh>
        <mesh geometry={pins}>
          <Material preset="nickel" />
        </mesh>
        <Anchor name="resistencia" position={[40, 16, 30]} />
      </Explode>

      {/* Adjustable thermostat, screwed to the plate. */}
      <Explode offset={[0, 52, 0]}>
        <group position={[STAT_X, PLATE_H, 0]}>
          <mesh geometry={statBase}>
            <Material preset="ceramicWhite" color="#e9e2d2" />
          </mesh>
          {/* Fixed strip and its silver contact. */}
          <mesh position={[4, 5, 0]}>
            <boxGeometry args={[34, 0.8, 8]} />
            <Material preset="brass" color="#c7a164" />
          </mesh>
          <mesh position={[18, 5.9, 0]}>
            <cylinderGeometry args={[2.2, 2.2, 1.2, 24]} />
            <Material preset="nickel" color="#efece4" roughness={0.15} />
          </mesh>
          {/* Bimetal strip: bends away from the fixed contact when hot. */}
          <group ref={blade} position={[-10, 9.8, 0]} rotation={[0, 0, 0]}>
            <group scale={[1, 1, 1]}>
              <mesh position={[16, 0.35, 0]}>
                <boxGeometry args={[34, 0.7, 9]} />
                <Material preset="steel" color="#b9b4a8" />
              </mesh>
              <mesh position={[16, -0.35, 0]}>
                <boxGeometry args={[34, 0.7, 9]} />
                <Material preset="brass" color="#b9813f" />
              </mesh>
              <mesh position={[28, -1.8, 0]}>
                <cylinderGeometry args={[2.2, 2.2, 2.2, 24]} />
                <Material preset="nickel" color="#efece4" roughness={0.15} />
              </mesh>
            </group>
          </group>
          <mesh geometry={screw} position={[-12, 9.4, 0]}>
            <Material preset="steel" />
          </mesh>
          <Anchor name="termostato" position={[22, 11, 4]} />
        </group>
      </Explode>

      {/* Thermal fuse under its clamp. */}
      <Explode offset={[0, 34, 26]}>
        <group position={[FUSE[0], FUSE[1] + 3, FUSE[2]]} rotation={[0, 0, Math.PI / 2]}>
          <mesh>
            <cylinderGeometry args={[2.4, 2.4, 13, 28]} />
            <Material preset="tin" color={p.blown ? '#9a7f55' : '#d9d7d0'} />
          </mesh>
          <mesh>
            <cylinderGeometry args={[0.6, 0.6, 24, 14]} />
            <Material preset="tin" />
          </mesh>
        </group>
        <mesh position={[FUSE[0], FUSE[1] + 3.2, FUSE[2]]}>
          <boxGeometry args={[4, 5.6, 5.8]} />
          <Material preset="steel" />
        </mesh>
        <Anchor name="fusivel" position={[FUSE[0], FUSE[1] + 7, FUSE[2]]} />
      </Explode>
      <Explode offset={[0, 60, 0]}>
        <mesh geometry={wires}>
          <Material preset="ceramicWhite" color="#e7dfcc" roughness={0.9} />
        </mesh>
      </Explode>

      <Explode offset={[0, 92, 0]}>
        <mesh geometry={shield} position={[0, SHIELD_Y, 0]}>
          <Material preset="zinc" color="#b6b8ba" roughness={0.45} clip />
        </mesh>
      </Explode>

      {/* Body, handle, dial, lamp and cord come off together. */}
      <Explode offset={[0, 150, 0]}>
        <mesh geometry={skirt} position={[0, BODY_Y - 15.5, 0]}>
          <Material preset="absDark" color="#25282d" roughness={0.6} clip cutColor="#4a4e55" />
        </mesh>
        <mesh geometry={body}>
          <Material
            preset="absWhite"
            color="#eef0ef"
            roughness={0.3}
            clearcoat={0.5}
            clip
            cutColor="#c3c7c8"
          />
        </mesh>
        <mesh geometry={handle}>
          <Material
            preset="absDark"
            color="#1f5f74"
            roughness={0.38}
            clearcoat={0.4}
            clip
            cutColor="#133c49"
          />
        </mesh>
        <mesh geometry={grip}>
          <Material preset="rubber" color="#22262b" roughness={0.85} clip />
        </mesh>
        <group ref={dial} position={[STAT_X, BODY_TOP - 0.5, 0]}>
          <mesh geometry={dialGeometry}>
            <Material preset="absDark" color="#1f5f74" roughness={0.4} />
          </mesh>
          <Decal
            map={scale}
            width={42}
            height={42}
            position={[0, 8.75, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
          />
        </group>
        <mesh position={[STAT_X, BODY_TOP - 14, 0]}>
          <cylinderGeometry args={[2.6, 2.6, 30, 20]} />
          <Material preset="steel" />
        </mesh>
        {/* Pointer on the body, in front of the dial. */}
        <mesh position={[STAT_X, BODY_TOP + 1, -25.5]}>
          <boxGeometry args={[2.2, 1, 5]} />
          <Material preset="absRed" />
        </mesh>
        <Anchor name="seletor" position={[STAT_X + 14, BODY_TOP + 8, 14]} />

        <group position={PILOT}>
          <mesh position={[0, 0, 13.6]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[4.6, 5, 4, 28]} />
            <Material
              color="#ff8a2a"
              roughness={0.25}
              clearcoat={0.8}
              {...emission('#ff6a14', p.pilot, 5)}
            />
          </mesh>
          <GlowSprite
            color="#ff7a22"
            intensity={p.pilot * 0.7}
            size={36}
            position={[0, 0, 18]}
            always
          />
          <Anchor name="piloto" position={[0, 0, 17]} />
        </group>

        <group position={[-92, 90, 0]} rotation={[0, 0, Math.PI / 2 - 0.25]}>
          <mesh geometry={boot}>
            <Material preset="rubber" color="#2b2f35" />
          </mesh>
        </group>
        <mesh geometry={cord}>
          <Material preset="rubber" color="#33383f" roughness={0.95} roughnessMap={noise} />
        </mesh>
        <Anchor name="cabo" position={[-116, 100, 0]} />
      </Explode>
    </group>
  );
}
