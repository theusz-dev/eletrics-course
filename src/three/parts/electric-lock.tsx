/**
 * Surface-mounted electric lock for pedestrian gates (fechadura elétrica de
 * sobrepor): a painted steel case about 120 × 90 × 32 mm, the faceplate with
 * the bevelled latch bolt, the key cylinder on the outside face and, inside,
 * the 12 V coil whose plunger releases the latch catch. When the coil is
 * energized the plunger is pulled in, the catch lets go and the latch can be
 * pushed back by the gate: it stays released until the gate opens. Two screw
 * terminals at the back take the cable from the door phone. Typical
 * construction; no brand.
 */
import { useMemo, useRef } from 'react';
import { Shape, type Group } from 'three';
import { Anchor, Explode } from '../core/view';
import { Material } from '../materials/Material';
import { FONT_SANS, fitText, getNoiseTexture, useCanvasTexture } from '../materials/textures';
import { useDisposable } from '../shapes/Wire';
import type { PartAnnotation, PartMeta, PartProps } from '../types';
import { Decal, useSmooth } from './_em-kit';
import { roundedBoxGeometry } from './_passive-common';

export interface ElectricLockProps {
  /** Coil energized (the button is pressed). */
  energized?: boolean;
  /** Latch pushed back (gate opening). */
  latchIn?: boolean;
  /** Case colour. */
  finish?: 'preto' | 'cinza';
}

const W = 120;
const H = 90;
const D = 32;
/** Faceplate on the +x side. */
const FACE_W = 4;
const LATCH = { w: 14, h: 22, d: 16 };
const COIL = { r: 11, len: 34 };

const resolve = (props: PartProps) => {
  const p = { ...meta.defaults, ...props };
  return {
    energized: p.energized === true,
    latchIn: p.latchIn === true,
    finish: p.finish === 'cinza' ? 'cinza' : 'preto',
  } as Required<ElectricLockProps>;
};

export const meta: PartMeta = {
  id: 'electric-lock',
  label: 'Fechadura elétrica',
  category: 'eletromecanicos',
  summary:
    'Fechadura elétrica de sobrepor para portão social: caixa de aço, lingueta, cilindro da chave e, por dentro, a bobina de 12 V que solta a trava quando o botão do porteiro é apertado.',
  defaults: { energized: false, latchIn: false, finish: 'preto' },
  controls: {
    energized: { kind: 'toggle', label: 'Bobina energizada (botão apertado)' },
    latchIn: { kind: 'toggle', label: 'Lingueta empurrada (portão abrindo)' },
    finish: {
      kind: 'select',
      label: 'Pintura',
      options: [
        { value: 'preto', label: 'Preta' },
        { value: 'cinza', label: 'Cinza' },
      ],
    },
  },
  annotations: (props) => {
    const p = resolve(props);
    const notes: PartAnnotation[] = [
      {
        at: [0, 0, 0],
        anchor: 'latch',
        text: 'Lingueta chanfrada: o portão empurra ao fechar e ela entra sozinha',
      },
      { at: [0, 0, 0], anchor: 'cylinder', text: 'Cilindro: abre com a chave, sem energia' },
      {
        at: [0, 0, 0],
        anchor: 'coil',
        text: p.energized
          ? 'Bobina energizada: o êmbolo foi puxado e soltou a trava'
          : 'Bobina de 12 V com o êmbolo de aço',
        exploded: true,
      },
      {
        at: [0, 0, 0],
        anchor: 'catch',
        text: 'Trava: segura a lingueta até a bobina puxar',
        exploded: true,
      },
      { at: [0, 0, 0], anchor: 'terminals', text: 'Bornes do cabo do porteiro (12 V)' },
    ];
    return notes;
  },
  explode: true,
  cutaway: true,
  describe: (props) => {
    const p = resolve(props);
    const state = p.energized
      ? 'com a bobina energizada: a trava está solta e o portão abre com um empurrão'
      : 'travada: a bobina está sem corrente e a trava segura a lingueta';
    return `Fechadura elétrica de sobrepor, ${state}.`;
  },
  view: [0.7, 0.45, 1],
};

/** Latch bolt: a block with the bevel on the side that meets the closing gate. */
function latchShape(): Shape {
  const s = new Shape();
  s.moveTo(0, -LATCH.d / 2);
  s.lineTo(LATCH.w, -LATCH.d / 2);
  s.lineTo(LATCH.w, LATCH.d / 2 - 9);
  s.lineTo(LATCH.w - 8, LATCH.d / 2);
  s.lineTo(0, LATCH.d / 2);
  s.closePath();
  return s;
}

export default function ElectricLock(props: ElectricLockProps) {
  const p = resolve(props as PartProps);
  const noise = getNoiseTexture();
  const caseColor = p.finish === 'cinza' ? '#6d7177' : '#232427';

  const body = useDisposable(() => roundedBoxGeometry(W, H, D, 3, 4), []);
  const plate = useDisposable(() => roundedBoxGeometry(FACE_W, H + 40, D + 6, 1.2, 2), []);
  const latch = useMemo(() => latchShape(), []);

  const label = useCanvasTexture(
    (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#e8e8e4';
      fitText(ctx, '12 V', w * 0.25, h * 0.5, w * 0.4, h * 0.5, { weight: 700, family: FONT_SANS });
      fitText(ctx, '~ / =', w * 0.72, h * 0.5, w * 0.4, h * 0.42, {
        weight: 600,
        family: FONT_SANS,
      });
    },
    'lock-label',
    { width: 256, height: 96, fonts: [`700 40px ${FONT_SANS}`] },
  );

  // Latch (slides in), plunger (pulled in) and catch (swings) follow the state.
  const latchRef = useRef<Group>(null);
  const plungerRef = useRef<Group>(null);
  const catchRef = useRef<Group>(null);
  useSmooth([p.latchIn ? 1 : 0, p.energized ? 1 : 0], ([inward, pulled]) => {
    if (latchRef.current) latchRef.current.position.x = W / 2 + FACE_W - inward! * (LATCH.w - 2);
    if (plungerRef.current) plungerRef.current.position.x = -pulled! * 8;
    if (catchRef.current) catchRef.current.rotation.z = pulled! * 0.5;
  });

  return (
    <group position={[0, H / 2 + 20, 0]}>
      {/* Case, cut open in the cutaway. */}
      <Explode offset={[0, H * 1.2, D * 1.4]}>
        <mesh geometry={body}>
          <Material
            preset="absBlack"
            clip
            color={caseColor}
            metalness={0.35}
            roughness={0.55}
            roughnessMap={noise}
            clearcoat={0.3}
            cutColor="#9a9ca0"
          />
        </mesh>
        <Decal map={label} position={[-W * 0.22, -H * 0.32, D / 2 + 0.05]} width={34} height={13} />
        {/* Key cylinder on the outside face. */}
        <group position={[W * 0.18, H * 0.12, D / 2]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 1.6]}>
            <cylinderGeometry args={[11, 11.5, 3.2, 40]} />
            <Material preset="brass" roughness={0.28} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 3]}>
            <cylinderGeometry args={[7.5, 7.5, 0.8, 32]} />
            <Material preset="brass" color="#c9a35a" roughness={0.35} />
          </mesh>
          <mesh position={[0, -1, 3.3]}>
            <boxGeometry args={[1.6, 9, 0.8]} />
            <Material preset="absBlack" color="#111" />
          </mesh>
          <Anchor name="cylinder" position={[8, 6, 3]} />
        </group>
      </Explode>

      {/* Faceplate with the latch window, fixed to the gate post side. */}
      <mesh geometry={plate} position={[W / 2 + FACE_W / 2, 0, 0]}>
        <Material preset="steel" color="#b9bbbe" roughness={0.38} roughnessMap={noise} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh
          key={s}
          position={[W / 2 + FACE_W + 0.2, s * (H / 2 + 12), 0]}
          rotation={[0, 0, Math.PI / 2]}
        >
          <cylinderGeometry args={[3.2, 3.2, 0.6, 20]} />
          <Material preset="zinc" />
        </mesh>
      ))}

      {/* Latch bolt. */}
      <group ref={latchRef} position={[W / 2 + FACE_W, 4, 0]}>
        <mesh position={[0, -LATCH.h / 2, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <extrudeGeometry args={[latch, { depth: LATCH.h, bevelEnabled: false }]} />
          <Material preset="brass" color="#d7b36a" roughness={0.3} />
        </mesh>
        {/* Tail of the latch inside the case: the catch rests against its end. */}
        <mesh position={[-16, 0, 0]}>
          <boxGeometry args={[32, 6, 6]} />
          <Material preset="steel" roughness={0.35} />
        </mesh>
        <Anchor name="latch" position={[LATCH.w - 2, 6, -LATCH.d / 2 + 2]} />
      </group>

      {/* Inside: coil with its plunger, and the catch it pulls. */}
      <group position={[-W * 0.12, -H * 0.12, 0]}>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[COIL.r, COIL.r, COIL.len, 40]} />
          <Material preset="magnetWire" />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[(s * (COIL.len + 2)) / 2, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[COIL.r + 2, COIL.r + 2, 2, 40]} />
            <Material preset="absBlack" color="#1b1b1e" />
          </mesh>
        ))}
        <group ref={plungerRef}>
          <mesh position={[COIL.len / 2 + 6, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[4.5, 4.5, 26, 24]} />
            <Material preset="steel" roughness={0.3} />
          </mesh>
        </group>
        <Anchor name="coil" position={[0, COIL.r, 6]} />
      </group>
      <group ref={catchRef} position={[W * 0.2 - 6, -H * 0.12, 0]}>
        <mesh position={[8, 10, 0]}>
          <boxGeometry args={[6, 34, 10]} />
          <Material preset="steel" color="#9fa2a6" roughness={0.42} />
        </mesh>
        <Anchor name="catch" position={[8, 24, 5]} />
      </group>

      {/* Screw terminals at the back. */}
      <group position={[-W / 2 + 18, H / 2 - 16, -D / 2 - 2]}>
        {[0, 1].map((i) => (
          <group key={i} position={[i * 14, 0, 0]}>
            <mesh>
              <boxGeometry args={[11, 12, 4]} />
              <Material preset="absWhite" color="#e8e5dc" />
            </mesh>
            <mesh position={[0, 0, -2.6]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[3, 3, 1.4, 16]} />
              <Material preset="zinc" />
            </mesh>
          </group>
        ))}
        <Anchor name="terminals" position={[7, 6, -3]} />
      </group>
    </group>
  );
}
