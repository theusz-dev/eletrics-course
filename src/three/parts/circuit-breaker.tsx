/**
 * Single-pole miniature circuit breaker for a DIN rail (disjuntor
 * termomagnético de trilho): the stepped white case 18 mm wide, the toggle,
 * and, in the cutaway, everything the current goes through. From the top
 * terminal it runs through the coil of the magnetic release, the fixed and
 * moving contacts, a copper braid and the bimetal strip, to the bottom
 * terminal. Beside the contacts, the arc chute: a stack of steel plates.
 *
 * Animated by props: the bimetal bends with `heat`, the plunger snaps in with
 * `plunger`, the contacts open and the toggle drops when `on` goes false, and
 * `arc` lights the arc between the contacts. Typical construction; no brand.
 *
 * Side view in the xy plane (x towards the front, y up), the case 18 mm thick
 * along z, so the default cut (z = 0) opens it like the drawings in books.
 */
import { useMemo, useRef } from 'react';
import {
  CatmullRomCurve3,
  Shape,
  Vector3,
  type Group,
  type Mesh,
  type MeshPhysicalMaterial,
} from 'three';
import { useFrame } from '@react-three/fiber';
import { Anchor, Explode } from '../core/view';
import { Material } from '../materials/Material';
import { FONT_SANS, fitText, getNoiseTexture, useCanvasTexture } from '../materials/textures';
import type { PartAnnotation, PartMeta, PartProps } from '../types';
import { Decal, useSmooth } from './_em-kit';

export interface CircuitBreakerProps {
  /** Contacts closed, toggle up. */
  on?: boolean;
  /** Bimetal temperature, 0 (cold) to 1 (bent enough to trip). */
  heat?: number;
  /** Plunger of the magnetic release pulled in (short circuit). */
  plunger?: boolean;
  /** Arc between the opening contacts. */
  arc?: boolean;
  /** Rated current (A), printed on the front. */
  rating?: number;
  /** Magnetic curve, printed before the rating. */
  curve?: 'B' | 'C' | 'D';
}

/** Case thickness (one module). */
const T = 18;
const BACK = -35;
const SHOULDER = 12;
const FRONT = 35;
const H = 85;
const HUMP = 22.5;

const COIL = { x: 4, y: 16, r: 6.2, len: 16 };
const ARM_PIVOT: [number, number] = [16, -12];
const ARM_TIP: [number, number] = [-4, -2];
const BIMETAL = { x: 8, y0: -31, len: 15 };
const LEVER_PIVOT: [number, number] = [29, 2];

const resolve = (props: PartProps) => {
  const p = { ...meta.defaults, ...props };
  const curve = p.curve === 'B' || p.curve === 'D' ? p.curve : 'C';
  return {
    on: p.on !== false,
    heat: Math.min(1, Math.max(0, Number(p.heat) || 0)),
    plunger: p.plunger === true,
    arc: p.arc === true,
    rating: Number(p.rating) > 0 ? Number(p.rating) : 16,
    curve,
  } as Required<CircuitBreakerProps>;
};

export const meta: PartMeta = {
  id: 'circuit-breaker',
  label: 'Disjuntor termomagnético',
  category: 'eletromecanicos',
  summary:
    'Disjuntor de trilho DIN de um polo em corte: bobina do disparo magnético, contatos, câmara de extinção do arco e lâmina bimetálica do disparo térmico.',
  defaults: { on: true, heat: 0, plunger: false, arc: false, rating: 16, curve: 'C' },
  controls: {
    on: { kind: 'toggle', label: 'Ligado (contatos fechados)' },
    heat: { kind: 'number', label: 'Aquecimento do bimetal', min: 0, max: 1, step: 0.05 },
    plunger: { kind: 'toggle', label: 'Êmbolo puxado (curto)' },
    arc: { kind: 'toggle', label: 'Arco entre os contatos' },
    curve: {
      kind: 'select',
      label: 'Curva',
      options: [
        { value: 'B', label: 'B' },
        { value: 'C', label: 'C' },
        { value: 'D', label: 'D' },
      ],
    },
  },
  annotations: (props) => {
    const p = resolve(props);
    const notes: PartAnnotation[] = [
      {
        at: [0, 0, 0],
        anchor: 'lever',
        text: p.on ? 'Alavanca ligada (I)' : 'Alavanca desarmada (O): a mola abriu os contatos',
      },
      {
        at: [0, 0, 0],
        anchor: 'coil',
        text: p.plunger
          ? 'Bobina: num curto, puxa o êmbolo na hora e solta a trava'
          : 'Bobina do disparo magnético, com o êmbolo no meio',
        exploded: true,
      },
      { at: [0, 0, 0], anchor: 'contacts', text: 'Contatos de prata', exploded: true },
      {
        at: [0, 0, 0],
        anchor: 'chute',
        text: 'Câmara de extinção: placas de aço que dividem e resfriam o arco',
        exploded: true,
      },
      {
        at: [0, 0, 0],
        anchor: 'bimetal',
        text:
          p.heat > 0.05
            ? 'Bimetal aquecido: ele se curva e empurra a trava'
            : 'Lâmina bimetálica do disparo térmico',
        exploded: true,
      },
      { at: [0, 0, 0], anchor: 'terminal', text: 'Borne de entrada (o fio vem do barramento)' },
    ];
    return notes;
  },
  explode: true,
  cutaway: true,
  describe: (props) => {
    const p = resolve(props);
    const state = !p.on
      ? 'desarmado, com os contatos abertos'
      : p.heat > 0.05
        ? 'ligado, com o bimetal aquecendo'
        : 'ligado, com os contatos fechados';
    return `Disjuntor termomagnético ${p.curve}${p.rating} de trilho DIN, ${state}.`;
  },
  view: [0.35, 0.25, 1],
};

function caseShape(): Shape {
  const s = new Shape();
  const y = H / 2;
  s.moveTo(BACK, -y);
  s.lineTo(SHOULDER, -y);
  s.lineTo(SHOULDER, -HUMP);
  s.lineTo(FRONT, -HUMP);
  s.lineTo(FRONT, HUMP);
  s.lineTo(SHOULDER, HUMP);
  s.lineTo(SHOULDER, y);
  s.lineTo(BACK, y);
  // Slot for the DIN rail at the back.
  s.lineTo(BACK, 17.5);
  s.lineTo(BACK + 7, 17.5);
  s.lineTo(BACK + 7, -17.5);
  s.lineTo(BACK, -17.5);
  s.closePath();
  return s;
}

/** A flat strip between two points of the side view. */
function Strip({
  from,
  to,
  w = 3,
  t = 1.2,
  preset = 'copper',
}: {
  from: [number, number];
  to: [number, number];
  w?: number;
  t?: number;
  preset?: 'copper' | 'steel' | 'brass';
}) {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const len = Math.hypot(dx, dy);
  return (
    <mesh
      position={[(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, 0]}
      rotation={[0, 0, Math.atan2(dy, dx)]}
    >
      <boxGeometry args={[len + t, t, w]} />
      <Material preset={preset} roughness={0.32} />
    </mesh>
  );
}

function Terminal({ y }: { y: number }) {
  return (
    <group position={[4, y, 0]}>
      <mesh>
        <boxGeometry args={[11, 8, 11]} />
        <Material preset="brass" roughness={0.36} />
      </mesh>
      <mesh position={[6, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[2.4, 2.4, 2, 16]} />
        <Material preset="zinc" />
      </mesh>
    </group>
  );
}

export default function CircuitBreaker(props: CircuitBreakerProps) {
  const p = resolve(props as PartProps);
  const noise = getNoiseTexture();
  const shape = useMemo(() => caseShape(), []);

  const label = useCanvasTexture(
    (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#26282c';
      fitText(ctx, `${p.curve}${p.rating}`, w * 0.5, h * 0.24, w * 0.8, h * 0.3, {
        weight: 800,
        family: FONT_SANS,
      });
      ctx.strokeStyle = '#26282c';
      ctx.lineWidth = h * 0.02;
      ctx.strokeRect(w * 0.24, h * 0.47, w * 0.52, h * 0.2);
      fitText(ctx, '3000', w * 0.5, h * 0.575, w * 0.42, h * 0.15, {
        weight: 700,
        family: FONT_SANS,
      });
      fitText(ctx, '230/400 V~', w * 0.5, h * 0.84, w * 0.8, h * 0.12, {
        weight: 600,
        family: FONT_SANS,
      });
    },
    `breaker-label-${p.curve}${p.rating}`,
    { width: 256, height: 256 },
  );

  // Toggle, moving contact, plunger and bimetal follow the props.
  const leverRef = useRef<Group>(null);
  const armRef = useRef<Group>(null);
  const plungerRef = useRef<Group>(null);
  const bimetalRef = useRef<Group>(null);
  useSmooth(
    [p.on ? 1 : 0, p.plunger ? 1 : 0, p.heat],
    ([on, pulled, heat]) => {
      if (leverRef.current) leverRef.current.rotation.z = -0.45 + on! * 0.9;
      if (armRef.current) armRef.current.rotation.z = (1 - on!) * 0.42;
      if (plungerRef.current) plungerRef.current.position.y = -pulled! * 7;
      if (bimetalRef.current) bimetalRef.current.rotation.z = -heat! * 0.22;
    },
    14,
  );

  // The hot bimetal glows a little; the arc flickers.
  const heatMat = useRef<MeshPhysicalMaterial>(null);
  const arcRef = useRef<Mesh>(null);
  useFrame(({ clock }) => {
    if (heatMat.current) heatMat.current.emissiveIntensity = p.heat * p.heat * 1.4;
    if (arcRef.current) {
      arcRef.current.visible = p.arc;
      const m = arcRef.current.material as MeshPhysicalMaterial;
      m.emissiveIntensity = 4 + 3 * Math.sin(clock.elapsedTime * 60);
    }
  });

  const arcCurve = useMemo(
    () =>
      new CatmullRomCurve3([
        new Vector3(ARM_TIP[0], 0, 0),
        new Vector3(-8, -1, 0.6),
        new Vector3(-12, -3.5, -0.4),
        new Vector3(-16, -2, 0.3),
        new Vector3(-20, -4, 0),
      ]),
    [],
  );
  const braid = useMemo(
    () =>
      new CatmullRomCurve3([
        new Vector3(15, -13, 0),
        new Vector3(13, -19, 1),
        new Vector3(8.6, -16.4, 0),
      ]),
    [],
  );

  const armLen = Math.hypot(ARM_TIP[0] - ARM_PIVOT[0], ARM_TIP[1] - ARM_PIVOT[1]);
  const armAngle = Math.atan2(ARM_TIP[1] - ARM_PIVOT[1], ARM_TIP[0] - ARM_PIVOT[0]);

  return (
    <group position={[0, H / 2, 0]}>
      {/* The case, cut open in the cutaway. */}
      <Explode offset={[0, 0, 60]}>
        <mesh position={[0, 0, -T / 2]}>
          <extrudeGeometry
            args={[
              shape,
              {
                depth: T,
                bevelEnabled: true,
                bevelSize: 0.8,
                bevelThickness: 0.8,
                bevelSegments: 2,
              },
            ]}
          />
          <Material
            preset="absWhite"
            clip
            color="#ecebe6"
            roughness={0.5}
            roughnessMap={noise}
            cutColor="#c9c7c0"
          />
        </mesh>
        <Decal
          map={label}
          clip
          position={[FRONT + 0.85, -12.5, 0]}
          rotation={[0, Math.PI / 2, 0]}
          width={15}
          height={15}
        />
        {/* Screw heads of the terminals, on the shoulders. */}
        {[-1, 1].map((s) => (
          <group key={s} position={[SHOULDER + 0.6, s * 33, 0]} rotation={[0, 0, Math.PI / 2]}>
            <mesh>
              <cylinderGeometry args={[3.4, 3.4, 1.2, 24]} />
              <Material preset="zinc" roughness={0.3} />
            </mesh>
            <mesh position={[0, -0.6, 0]}>
              <boxGeometry args={[5, 0.6, 0.9]} />
              <Material preset="absBlack" color="#2b2c2e" />
            </mesh>
          </group>
        ))}
      </Explode>

      {/* Toggle, through the window on the front. */}
      <group ref={leverRef} position={[...LEVER_PIVOT, 0]}>
        <mesh position={[7, 0, 0]}>
          <boxGeometry args={[14, 6, 11]} />
          <Material preset="absDark" color="#3a3d42" roughness={0.45} />
        </mesh>
        <mesh position={[13.2, 0, 0]}>
          <boxGeometry args={[1.6, 7, 11.4]} />
          <Material preset="absDark" color="#2f3236" roughness={0.5} />
        </mesh>
        <Anchor name="lever" position={[14, 3, 5]} />
      </group>
      {/* Link from the toggle to the latch of the moving contact. */}
      <Strip
        from={[LEVER_PIVOT[0] - 2, LEVER_PIVOT[1] - 1]}
        to={[18, -9]}
        w={2}
        t={1.4}
        preset="steel"
      />

      <Terminal y={34} />
      <Terminal y={-34} />
      <Anchor name="terminal" position={[4, 38, 6]} />

      {/* Top terminal to the coil, coil to the fixed contact. */}
      <Strip from={[4, 30]} to={[4, COIL.y + COIL.len / 2 + 1]} w={4} />
      <group position={[COIL.x, COIL.y, 0]}>
        <mesh>
          <cylinderGeometry args={[COIL.r, COIL.r, COIL.len, 32, 1, true]} />
          <Material preset="magnetWire" side={2} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[0, (s * (COIL.len + 1)) / 2, 0]}>
            <cylinderGeometry args={[COIL.r + 1.2, COIL.r + 1.2, 1, 32]} />
            <Material preset="pbtBlack" color="#2a2b2e" />
          </mesh>
        ))}
        <group ref={plungerRef}>
          <mesh position={[0, 0, 0]}>
            <cylinderGeometry args={[2.4, 2.4, COIL.len + 4, 20]} />
            <Material preset="steel" roughness={0.28} />
          </mesh>
        </group>
        <Anchor name="coil" position={[-COIL.r, 4, 6]} />
      </group>
      <Strip from={[COIL.x + 3, COIL.y - COIL.len / 2 - 1]} to={[COIL.x + 3, 2]} w={4} />
      <Strip from={[COIL.x + 3, 1.2]} to={[ARM_TIP[0] - 1, 1.2]} w={4} />
      {/* Fixed contact (silver pad) and its arc runner to the chute. */}
      <mesh position={[ARM_TIP[0], 0.2, 0]}>
        <boxGeometry args={[3.4, 1.2, 3.4]} />
        <Material preset="nickel" color="#e3e4e6" roughness={0.25} />
      </mesh>
      <Strip from={[ARM_TIP[0] - 1, 1.2]} to={[-22, 4.5]} w={3} t={1} />
      <Anchor name="contacts" position={[ARM_TIP[0], 0, 6]} />

      {/* Moving contact arm, opened by the spring when the latch lets go. */}
      <group ref={armRef} position={[...ARM_PIVOT, 0]}>
        <group rotation={[0, 0, armAngle]}>
          <mesh position={[armLen / 2, 0, 0]}>
            <boxGeometry args={[armLen + 2, 2, 3.6]} />
            <Material preset="copper" roughness={0.3} />
          </mesh>
        </group>
        <mesh position={[ARM_TIP[0] - ARM_PIVOT[0], ARM_TIP[1] - ARM_PIVOT[1] + 1.3, 0]}>
          <boxGeometry args={[3.4, 1.2, 3.4]} />
          <Material preset="nickel" color="#e3e4e6" roughness={0.25} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[1.6, 1.6, 8, 16]} />
          <Material preset="steel" />
        </mesh>
      </group>
      <mesh ref={arcRef} visible={false}>
        <tubeGeometry args={[arcCurve, 24, 0.7, 8, false]} />
        <meshPhysicalMaterial
          color="#d9ecff"
          emissive="#9fd0ff"
          emissiveIntensity={5}
          toneMapped={false}
        />
      </mesh>

      {/* Arc chute: a stack of steel plates beside the contacts. */}
      <group position={[-17, -3.5, 0]}>
        {Array.from({ length: 8 }, (_, i) => (
          <mesh key={i} position={[-7 + i * 2, 0, 0]}>
            <boxGeometry args={[0.7, 15, 13]} />
            <Material preset="steel" color="#8d9198" roughness={0.45} />
          </mesh>
        ))}
        <Anchor name="chute" position={[-4, 8, 6.5]} />
      </group>

      {/* Copper braid from the arm to the bimetal. */}
      <mesh>
        <tubeGeometry args={[braid, 16, 0.9, 8, false]} />
        <Material preset="copper" color="#b87333" roughness={0.6} />
      </mesh>

      {/* Bimetal: two metals side by side, bending towards the trip bar. */}
      <group ref={bimetalRef} position={[BIMETAL.x, BIMETAL.y0, 0]}>
        <mesh position={[-0.6, BIMETAL.len / 2, 0]}>
          <boxGeometry args={[1.2, BIMETAL.len, 5]} />
          <meshPhysicalMaterial
            ref={heatMat}
            color="#c2774a"
            metalness={0.9}
            roughness={0.35}
            emissive="#ff4a1a"
            emissiveIntensity={0}
          />
        </mesh>
        <mesh position={[0.6, BIMETAL.len / 2, 0]}>
          <boxGeometry args={[1.2, BIMETAL.len, 5]} />
          <Material preset="steel" color="#a5a8ad" roughness={0.4} />
        </mesh>
        <Anchor name="bimetal" position={[2, BIMETAL.len * 0.6, 4]} />
      </group>
      <Strip from={[BIMETAL.x, BIMETAL.y0]} to={[BIMETAL.x, -30.5]} w={4} />
      {/* Trip bar the bimetal and the plunger push. */}
      <mesh position={[13.5, -14, 0]} rotation={[0, 0, -0.5]}>
        <boxGeometry args={[2, 12, 6]} />
        <Material preset="pbtBlack" color="#3a3b3f" roughness={0.6} />
      </mesh>
    </group>
  );
}
