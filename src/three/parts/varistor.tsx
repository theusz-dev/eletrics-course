/**
 * Metal-oxide varistor (MOV), the dipped disc at the mains input of power
 * supplies and gate control boards: a sintered zinc-oxide disc with a silver
 * electrode fired on each face, one lead per face, under a blue epoxy
 * coating. The code is the usual "<disc diameter>D<varistor voltage>": 14D471
 * is a 14 mm disc that starts to conduct at about 470 V (for 220 V mains;
 * 07D/10D/14D/20D and 271/431/471 are typical). `burst` draws the varistor
 * after a big surge: the coating cracked open and charred, the disc split.
 */
import { formatNumber } from '../core/format';
import { Anchor, Explode } from '../core/view';
import { Material } from '../materials/Material';
import { FONT_SANS, fitText, getNoiseTexture, useCanvasTexture } from '../materials/textures';
import { useDisposable, Wire } from '../shapes/Wire';
import type { PartAnnotation, PartMeta, PartProps, Vec3 } from '../types';
import { blobBottom, blobDecalGeometry, blobGeometry, type BlobShape } from './_passive-common';

export interface VaristorProps {
  /** Disc diameter code (mm): 7, 10, 14 or 20. */
  diameter?: number;
  /** Varistor voltage (V at 1 mA): 271 = 270 V, 471 = 470 V. */
  voltage?: number;
  /** Blown by a surge. */
  burst?: boolean;
  /** Lead length below the body (mm). */
  leadLength?: number;
}

const LEAD = 0.8;
const DIAMETERS = [7, 10, 14, 20];
const VOLTAGES = [270, 430, 470, 560];

/** "471" for 470 V: two digits and a power of ten. */
export function varistorVoltageCode(volts: number): string {
  const exp = Math.max(0, Math.floor(Math.log10(volts)) - 1);
  return `${Math.round(volts / 10 ** exp)}${exp}`;
}

export const varistorCode = (diameter: number, volts: number) =>
  `${String(diameter).padStart(2, '0')}D${varistorVoltageCode(volts)}`;

function shapeOf(diameter: number): {
  shape: BlobShape;
  pitch: number;
  core: { r: number; t: number };
} {
  const d = diameter + 1.5;
  const t = diameter >= 14 ? 1.6 : 1.2;
  const c = t / 2 + 0.25 + LEAD + 0.35;
  return {
    shape: { a: d / 2, b: d / 2, c, e1: 0.55, e2: 1, drip: 0.12, bottom: 0.2, taper: 0.1 },
    pitch: diameter >= 14 ? 7.5 : 5,
    core: { r: diameter / 2 - 0.3, t },
  };
}

const resolve = (props: PartProps) => {
  const p = { ...meta.defaults, ...props };
  const diameter = DIAMETERS.includes(Number(p.diameter)) ? Number(p.diameter) : 14;
  const voltage = Number(p.voltage) > 0 ? Number(p.voltage) : 470;
  return {
    diameter,
    voltage,
    burst: p.burst === true,
    leadLength: Number(p.leadLength) || 12,
  };
};

export const meta: PartMeta = {
  id: 'varistor',
  label: 'Varistor',
  category: 'passivos',
  summary:
    'Varistor de óxido metálico (o disco azul na entrada da rede): quase não conduz na tensão normal e conduz muito num surto, desviando o pico. Pode aparecer estourado depois de um raio.',
  defaults: { diameter: 14, voltage: 470, burst: false, leadLength: 12 },
  controls: {
    diameter: {
      kind: 'select',
      label: 'Diâmetro do disco',
      options: DIAMETERS.map((d) => ({ value: d, label: `${d} mm` })),
    },
    voltage: {
      kind: 'select',
      label: 'Tensão do varistor',
      options: VOLTAGES.map((v) => ({ value: v, label: `${formatNumber(v)} V` })),
    },
    burst: { kind: 'toggle', label: 'Estourado por um surto' },
    leadLength: { kind: 'number', label: 'Terminais', min: 3, max: 25, step: 1, unit: 'mm' },
  },
  annotations: (props) => {
    const p = resolve(props);
    const { shape: s, pitch } = shapeOf(p.diameter);
    const cy = p.leadLength - blobBottom(s);
    const notes: PartAnnotation[] = [
      {
        at: [s.a * 0.3, cy + s.b * 0.35, s.c] as Vec3,
        text: `Código ${varistorCode(p.diameter, p.voltage)}: disco de ${p.diameter} mm, conduz a partir de uns ${formatNumber(p.voltage)} V`,
        exploded: false,
      },
      {
        at: [pitch / 2, p.leadLength * 0.45, 0] as Vec3,
        text: 'Ligado entre fase e neutro, logo depois do fusível',
        exploded: false,
      },
      { at: [0, 0, 0] as Vec3, text: 'Disco de óxido de zinco', anchor: 'disc' },
      {
        at: [0, 0, 0] as Vec3,
        text: 'Eletrodo de prata em cada face',
        anchor: 'electrode',
        exploded: true,
      },
    ];
    if (p.burst)
      notes.push({
        at: [0, 0, 0],
        anchor: 'crack',
        text: 'Estourado: o revestimento abriu e queimou. O fusível de entrada quase sempre rompe junto',
      });
    return notes;
  },
  explode: true,
  cutaway: true,
  describe: (props) => {
    const p = resolve(props);
    const base = `Varistor de óxido metálico ${varistorCode(p.diameter, p.voltage)}: disco azul de ${p.diameter} mm que passa a conduzir perto de ${formatNumber(p.voltage)} V`;
    return p.burst ? `${base}, estourado e chamuscado por um surto.` : `${base}.`;
  },
  view: [0.5, 0.45, 1.6],
};

export default function Varistor(props: VaristorProps) {
  const p = resolve(props as PartProps);
  const g = shapeOf(p.diameter);
  const s = g.shape;
  const cy = -blobBottom(s);
  const code = varistorCode(p.diameter, p.voltage);
  const half = g.pitch / 2;

  const bodyGeometry = useDisposable(() => blobGeometry(s), [s]);
  const frontGeometry = useDisposable(
    () => blobDecalGeometry(s, { uw: s.a * 1.8, uh: s.b * 1.8, side: 1, reach: 0.85 }),
    [s],
  );

  const front = useCanvasTexture(
    (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#f4f4f2';
      fitText(ctx, code, w / 2, h * 0.42, w * 0.7, h * 0.2, { weight: 700, family: FONT_SANS });
      fitText(ctx, 'MOV', w / 2, h * 0.64, w * 0.35, h * 0.12, { weight: 600, family: FONT_SANS });
      if (p.burst) {
        // Soot spreading from the split, over the print.
        const grad = ctx.createRadialGradient(w * 0.6, h * 0.3, 2, w * 0.6, h * 0.3, w * 0.62);
        grad.addColorStop(0, 'rgba(8,5,3,1)');
        grad.addColorStop(0.35, 'rgba(20,12,8,0.85)');
        grad.addColorStop(0.7, 'rgba(40,26,16,0.35)');
        grad.addColorStop(1, 'rgba(40,26,16,0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
        // The jagged crack line across the face.
        ctx.strokeStyle = '#050302';
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.lineWidth = w * 0.035;
        ctx.beginPath();
        const crack = [
          [0.12, 0.62],
          [0.3, 0.5],
          [0.38, 0.55],
          [0.52, 0.36],
          [0.6, 0.4],
          [0.74, 0.18],
          [0.86, 0.1],
        ];
        crack.forEach(([x, y], i) => (i ? ctx.lineTo(x! * w, y! * h) : ctx.moveTo(x! * w, y! * h)));
        ctx.stroke();
        ctx.lineWidth = w * 0.012;
        ctx.beginPath();
        ctx.moveTo(0.52 * w, 0.36 * h);
        ctx.lineTo(0.46 * w, 0.2 * h);
        ctx.moveTo(0.38 * w, 0.55 * h);
        ctx.lineTo(0.4 * w, 0.72 * h);
        ctx.stroke();
      }
    },
    `${code}|${p.burst}`,
    { width: 256, height: 256, fonts: [`700 40px ${FONT_SANS}`] },
  );

  const noise = getNoiseTexture();
  const { r, t } = g.core;
  const zFace = t / 2 + 0.02;
  const leadZ = zFace + 0.04 + LEAD / 2;
  const leadPoints = (side: 1 | -1): Vec3[] => [
    [side * half, -(p.leadLength + cy), 0],
    [side * half, -r - 1.6, 0],
    [side * half * 0.6, -r * 0.7, side * leadZ],
    [side * half * 0.35, r * 0.3, side * leadZ],
  ];

  return (
    <group position={[0, p.leadLength, 0]}>
      <Explode offset={[0, s.b * 2.4 + 3, 0]}>
        <group position={[0, cy, 0]}>
          <mesh geometry={bodyGeometry}>
            <Material
              preset="epoxyOrange"
              clip
              color={p.burst ? '#1c2840' : '#1f4fa6'}
              roughnessMap={noise}
              roughness={p.burst ? 0.85 : 0.4}
              clearcoat={p.burst ? 0.05 : 0.5}
              clearcoatRoughness={0.35}
              cutColor="#163a78"
            />
          </mesh>
          <mesh geometry={frontGeometry}>
            <Material
              preset="epoxyBlack"
              clip
              color="#ffffff"
              map={front}
              transparent
              depthWrite={false}
              polygonOffset
              polygonOffsetFactor={-2}
              roughness={0.5}
            />
          </mesh>
          {p.burst && (
            <group position={[s.a * 0.1, s.b * 0.25, 0]} rotation={[0, 0, 0.6]}>
              {/* The split: a dark gash through the coating, front to back, with a chipped edge. */}
              <mesh>
                <boxGeometry args={[s.a * 0.9, 0.7, s.c * 2.15]} />
                <Material preset="carbonFilm" color="#0d0907" roughness={0.95} />
              </mesh>
              <mesh position={[s.a * 0.42, 0.4, 0]} rotation={[0.3, 0.2, 0.6]}>
                <boxGeometry args={[1.8, 1.4, s.c * 2.2]} />
                <Material preset="carbonFilm" color="#14100c" roughness={0.95} />
              </mesh>
              <Anchor name="crack" position={[0, 0.3, s.c]} />
            </group>
          )}
        </group>
      </Explode>

      <group position={[0, cy, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[r, r, t, 64]} />
          <Material preset="ceramicTan" color={p.burst ? '#4a4540' : '#8d8f8a'} roughness={0.8} />
        </mesh>
        <Anchor name="disc" position={[-r * 0.85, r * 0.3, 0]} />
        {([1, -1] as const).map((side) => (
          <Explode key={side} offset={[side * 2.6, 0, side * 3.2]}>
            <mesh position={[0, 0, side * zFace]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[r - 0.5, r - 0.5, 0.04, 64]} />
              <Material preset="aluminum" color="#d8d8d4" roughness={0.55} />
            </mesh>
            <Wire points={leadPoints(side)} radius={LEAD / 2} bend={0.8} />
            <mesh position={[side * half * 0.36, r * 0.12, side * leadZ]} scale={[1, 1.8, 0.6]}>
              <sphereGeometry args={[0.55, 16, 12]} />
              <Material preset="solder" />
            </mesh>
            {side === 1 && <Anchor name="electrode" position={[r * 0.45, -r * 0.3, zFace]} />}
          </Explode>
        ))}
      </group>
    </group>
  );
}
