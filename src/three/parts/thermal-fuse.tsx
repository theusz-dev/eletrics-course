/**
 * Thermal fuse (thermal cut-off), axial type: a tinned metal case Ø 4 × 11 mm
 * with a wax pellet inside. While the pellet is solid, a spring keeps a star
 * contact pressed against the insulated lead; when it melts, the other spring
 * pushes the contact away and the fuse opens for good. Sizes from typical
 * pellet-type datasheets (case Ø 4 × 11 mm, leads Ø 1 mm). `blown` shows the
 * melted pellet and the contact moved away.
 */
import { useRef } from 'react';
import { CylinderGeometry, type Group, type Mesh } from 'three';
import { formatNumber } from '../core/format';
import { Anchor, Explode } from '../core/view';
import { Material } from '../materials/Material';
import { FONT_SANS, fitText, useCanvasTexture } from '../materials/textures';
import { axialLathe, tube } from '../shapes/geometry';
import { useDisposable } from '../shapes/Wire';
import type { PartMeta, Vec3 } from '../types';
import { HelixCurve, mergeAll } from './_em-geometry';
import { useSmooth } from './_em-kit';

export interface ThermalFuseProps {
  /** Opening temperature printed on the case (°C). */
  cutoff?: number;
  blown?: boolean;
}

const R = 2;
const L = 11;
const LEAD = 16;
const AXIS = R;
/** Positions along X: pellet at the left, insulated lead entering from the right. */
const PELLET: [number, number] = [-5, -2];
const CONTACT_CLOSED = 0.9;
const CONTACT_OPEN = -2.2;
/** Free length of the spring geometry (mm). */
const SPRING = 3;

export const meta: PartMeta = {
  id: 'thermal-fuse',
  label: 'Fusível térmico',
  category: 'passivos',
  summary:
    'Fusível térmico axial: abre de vez quando a temperatura chega ao valor gravado no corpo, mesmo com corrente normal.',
  defaults: { cutoff: 240, blown: false },
  controls: {
    cutoff: {
      kind: 'select',
      label: 'Temperatura',
      options: [115, 125, 142, 167, 192, 216, 240].map((t) => ({ value: t, label: `${t} °C` })),
    },
    blown: { kind: 'toggle', label: 'Aberto pelo calor' },
  },
  annotations: (p) => [
    {
      at: [0, 2 * R + 0.2, 0],
      text: `Temperatura de abertura gravada no corpo: ${formatNumber(Number(p.cutoff))} °C`,
      exploded: false,
    },
    {
      at: [0, 0, 0],
      anchor: 'pastilha',
      text: p.blown
        ? 'Pastilha derretida: já não segura a mola'
        : 'Pastilha: sólida até a temperatura de abertura',
      exploded: true,
    },
    {
      at: [0, 0, 0],
      anchor: 'contato',
      text: p.blown
        ? 'Contato afastado do terminal: circuito aberto para sempre'
        : 'Contato encostado no terminal: circuito fechado',
      exploded: true,
    },
    { at: [0, 0, 0], anchor: 'resina', text: 'Resina: isola este terminal do corpo' },
    {
      at: [-L / 2 - 8, AXIS + 0.5, 0],
      text: 'Terminal: emenda por crimpagem, porque a solda quente abre o fusível',
    },
  ],
  explode: true,
  cutaway: true,
  describe: (p) =>
    `Fusível térmico de ${formatNumber(Number(p.cutoff))} °C, corpo metálico com um terminal em cada ponta. ${
      p.blown
        ? 'Aberto: a pastilha derreteu e o contato se afastou do terminal.'
        : 'Fechado: a pastilha sólida mantém o contato encostado no terminal.'
    }`,
  view: [0.35, 0.7, 1.5],
};

export default function ThermalFuse(props: ThermalFuseProps) {
  const p = { ...meta.defaults, ...props } as Required<ThermalFuseProps>;
  const contact = useRef<Group>(null);
  const springA = useRef<Mesh>(null);
  const springB = useRef<Mesh>(null);
  const pellet = useRef<Mesh>(null);

  useSmooth(
    [p.blown ? 1 : 0],
    ([open = 0]) => {
      const x = CONTACT_CLOSED + (CONTACT_OPEN - CONTACT_CLOSED) * open;
      contact.current?.position.set(x, 0, 0);
      // Pellet: 3 mm long when solid, a thin puddle at the end when melted.
      const width = 1 - 0.72 * open;
      pellet.current?.scale.set(1, width, 1);
      const end = PELLET[0] + (PELLET[1] - PELLET[0]) * width;
      if (springA.current) {
        springA.current.position.x = end + 0.3;
        springA.current.scale.x = Math.max(x - 0.2 - end - 0.3, 0.2) / SPRING;
      }
      if (springB.current) {
        springB.current.position.x = x + 0.2;
        springB.current.scale.x = (3.6 - x - 0.2) / SPRING;
      }
    },
    8,
  );

  const shell = useDisposable(
    () =>
      axialLathe(
        [
          [0.5, 0],
          [R - 0.5, 0],
          [R - 0.12, 0.15],
          [R, 0.5],
          [R, L - 0.5],
          [R - 0.25, L],
          [R - 0.45, L],
          [R - 0.3, L - 0.6],
          [R - 0.3, 0.5],
          [R - 0.6, 0.3],
          [0.5, 0.3],
          [0.5, 0],
        ],
        48,
      ).rotateZ(-Math.PI / 2),
    [],
  );
  const resin = useDisposable(
    () =>
      axialLathe(
        [
          [0, 0],
          [R - 0.35, 0],
          [R - 0.35, 1.3],
          [R - 0.6, 1.8],
          [0.9, 3],
          [0.55, 3.2],
          [0, 3.2],
        ],
        40,
      ).rotateZ(-Math.PI / 2),
    [],
  );
  // Springs along X, stretched to the space they fill.
  const spring = useDisposable(() => {
    const g = tube(new HelixCurve(1.05, SPRING, 6), 0.13, { radial: 8, segments: 120 });
    g.rotateZ(-Math.PI / 2);
    return g;
  }, []);
  const star = useDisposable(() => {
    const disc = new CylinderGeometry(R - 0.36, R - 0.36, 0.16, 32).rotateZ(Math.PI / 2);
    const boss = new CylinderGeometry(0.7, 0.7, 0.4, 24).rotateZ(Math.PI / 2);
    return mergeAll([disc, boss]);
  }, []);

  const label = `${p.cutoff}°C  10A 250V`;
  const print = useCanvasTexture(
    (ctx, w, h) => {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
      ctx.save();
      ctx.translate(w * 0.25, h / 2);
      ctx.rotate(Math.PI / 2);
      ctx.fillStyle = '#3c3f44';
      fitText(ctx, label, 0, 0, h * 0.78, w * 0.13, { weight: 700, family: FONT_SANS });
      ctx.restore();
    },
    label,
    { width: 512, height: 512, fonts: [`700 40px ${FONT_SANS}`] },
  );

  const lead = (x0: number, x1: number): Vec3 => [(x0 + x1) / 2, 0, 0];

  return (
    <group position={[0, AXIS, 0]}>
      {/* Left lead, riveted to the case. */}
      <Explode offset={[-6, 0, 0]}>
        <mesh position={lead(-L / 2 - LEAD, -L / 2 + 0.3)} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.5, 0.5, LEAD + 0.3, 20]} />
          <Material preset="tin" />
        </mesh>
        <mesh position={[-L / 2 + 0.35, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.95, 0.95, 0.25, 24]} />
          <Material preset="tin" />
        </mesh>
      </Explode>
      <Explode offset={[0, 7, 0]}>
        <mesh geometry={shell} position={[-L / 2, 0, 0]}>
          <Material
            preset="tin"
            color="#dcdad2"
            map={print}
            roughness={0.32}
            clip
            cutColor="#8f8d87"
          />
        </mesh>
      </Explode>
      {/* Mechanism. */}
      <mesh ref={pellet} position={[PELLET[0], 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
        <PelletGeometry />
        <Material preset="absBlack" color={p.blown ? '#a9762c' : '#c98f3a'} roughness={0.6} />
      </mesh>
      <Anchor name="pastilha" position={[-4, 1.4, 0]} />
      <mesh ref={springA} geometry={spring}>
        <Material preset="steel" roughness={0.25} />
      </mesh>
      <mesh ref={springB} geometry={spring} scale={[1, 0.72, 0.72]}>
        <Material preset="steel" roughness={0.25} />
      </mesh>
      <group ref={contact}>
        <mesh geometry={star}>
          <Material preset="nickel" color="#efe9dc" roughness={0.18} />
        </mesh>
        <Anchor name="contato" position={[0, 1.4, 0]} />
      </group>
      {/* Insulated lead with its resin plug. */}
      <Explode offset={[7, 0, 0]}>
        <mesh position={lead(1.1, L / 2 + LEAD)} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.5, 0.5, L / 2 + LEAD - 1.1, 20]} />
          <Material preset="tin" />
        </mesh>
        <mesh geometry={resin} position={[3.7, 0, 0]}>
          <Material preset="epoxyBlack" color="#8c2f22" roughness={0.45} clip />
        </mesh>
        <Anchor name="resina" position={[L / 2 + 0.6, 1.1, 0]} />
      </Explode>
    </group>
  );
}

/** Pellet Ø 3,2 × 3 mm standing on y = 0, so it shrinks towards its end. */
function PelletGeometry() {
  const geometry = useDisposable(
    () => new CylinderGeometry(R - 0.42, R - 0.42, PELLET[1] - PELLET[0], 32).translate(0, 1.5, 0),
    [],
  );
  return <primitive object={geometry} attach="geometry" />;
}
