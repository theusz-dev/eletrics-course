/**
 * Offset dish for Ku-band satellite TV, 60 cm, the kind that replaced the
 * big C-band mesh dishes on Brazilian roofs. The reflector is an off-axis
 * cut of a paraboloid of 400 mm focal length: the focus sits below the
 * reflector, where the arm holds the LNB, so the LNB does not shade the
 * dish, and the dish stands more upright than the direction it receives
 * from. The bracket on the mast turns in azimuth and tilts in elevation,
 * with a degree scale. Typical dimensions; no maker's model.
 */
import { BufferGeometry, DoubleSide, Float32BufferAttribute } from 'three';
import { formatNumber } from '../core/format';
import { Anchor, Explode } from '../core/view';
import { Material } from '../materials/Material';
import { useDisposable, Wire } from '../shapes/Wire';
import type { PartMeta, PartProps } from '../types';

export interface SatelliteDishProps {
  /** Elevation of the direction the dish receives from (degrees). */
  elevation?: number;
}

const F = 400;
/** Centre of the cut, above the paraboloid's axis (mm). */
const Y0 = 360;
const RX = 300;
const RY = 275;
const MAST = { r: 21, h: 700 };

const resolve = (props: PartProps) => {
  const p = { ...meta.defaults, ...props };
  return { elevation: Math.min(Math.max(Number(p.elevation), 10), 90) };
};

const z = (x: number, y: number) => (x * x + y * y) / (4 * F);

/** The reflector: an elliptical cut of the paraboloid z = r²/4F, centred at (0, Y0). */
function reflectorGeometry(): BufferGeometry {
  const rings = 24;
  const segments = 64;
  const pos: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= rings; i++) {
    const r = i / rings;
    for (let j = 0; j <= segments; j++) {
      const t = (j / segments) * Math.PI * 2;
      const x = RX * r * Math.cos(t);
      const y = Y0 + RY * r * Math.sin(t);
      pos.push(x, y, z(x, y));
    }
  }
  for (let i = 0; i < rings; i++)
    for (let j = 0; j < segments; j++) {
      const a = i * (segments + 1) + j;
      const b = a + segments + 1;
      index.push(a, b, a + 1, b, b + 1, a + 1);
    }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

export const meta: PartMeta = {
  id: 'satellite-dish',
  label: 'Antena parabólica offset (banda Ku)',
  category: 'conexoes',
  summary:
    'Parabólica de 60 cm para TV por satélite na banda Ku: o refletor é um pedaço fora do centro de uma parábola, e o LNB fica no foco, preso no braço, abaixo do prato.',
  defaults: { elevation: 50 },
  controls: {
    elevation: { kind: 'number', label: 'Elevação', min: 10, max: 90, step: 1, unit: '°' },
  },
  annotations: [
    { at: [0, 0, 0], anchor: 'sd-reflector', text: 'Refletor: concentra o sinal no foco' },
    { at: [0, 0, 0], anchor: 'sd-lnb', text: 'LNB no foco: amplifica e baixa a frequência' },
    { at: [0, 0, 0], anchor: 'sd-arm', text: 'Braço: segura o LNB no foco' },
    { at: [0, 0, 0], anchor: 'sd-scale', text: 'Escala de elevação do suporte' },
    { at: [0, 0, 0], anchor: 'sd-cable', text: 'Cabo coaxial com conector F' },
    { at: [0, 0, 0], anchor: 'sd-mast', text: 'Mastro: gira para acertar o azimute' },
  ],
  explode: true,
  describe: (props) => {
    const p = resolve(props);
    return `Antena parabólica offset de 60 cm num mastro, recebendo de ${formatNumber(p.elevation, 2)}° acima do horizonte. O prato fica mais em pé que essa direção, porque o foco está abaixo dele; o braço segura o LNB no foco, e o cabo coaxial desce pelo braço até o mastro.`;
  },
  view: [1, 0.35, 0.8],
  ground: 'nenhum',
};

export default function SatelliteDish(props: SatelliteDishProps) {
  const p = resolve(props as PartProps);
  const reflector = useDisposable(reflectorGeometry, []);
  // Pivot at the back of the reflector's centre; the dish group is moved so that point sits at the origin.
  const back: [number, number, number] = [0, -Y0, -z(0, Y0) + 12];
  const tilt = -(p.elevation * Math.PI) / 180;
  const lnb: [number, number, number] = [0, 0, F];
  // The LNB's horn (local +Y) points at the reflector's centre.
  const toCentre = Math.atan2(z(0, Y0) - F, Y0);
  // Tangent of the reflector at its centre: the back plate follows it.
  const slope = Math.atan(Y0 / (2 * F));
  const normal = [0, -Math.sin(slope), Math.cos(slope)] as const;

  return (
    <group>
      {/* Mast and clamp. */}
      <mesh position={[0, MAST.h / 2, -60]}>
        <cylinderGeometry args={[MAST.r, MAST.r, MAST.h, 32]} />
        <Material preset="zinc" />
      </mesh>
      <Anchor name="sd-mast" position={[MAST.r, MAST.h * 0.4, -60]} />
      <mesh position={[0, MAST.h - 20, -60]}>
        <boxGeometry args={[60, 80, 60]} />
        <Material preset="steel" />
      </mesh>
      {/* Elevation scale plate, beside the pivot. */}
      <mesh position={[34, MAST.h + 10, -30]}>
        <boxGeometry args={[4, 90, 90]} />
        <Material preset="steel" />
      </mesh>
      <Anchor name="sd-scale" position={[37, MAST.h + 30, -30]} />
      <group position={[0, MAST.h + 10, 0]} rotation={[tilt, 0, 0]}>
        <group position={back}>
          <Explode offset={[0, 0, -120]}>
            <mesh geometry={reflector}>
              <Material preset="absGray" color="#c9cdd1" roughness={0.6} side={DoubleSide} />
            </mesh>
            <mesh
              position={[0, Y0 - 18 * normal[1], z(0, Y0) - 18 * normal[2]]}
              rotation={[slope, 0, 0]}
            >
              <boxGeometry args={[120, 160, 20]} />
              <Material preset="steel" />
            </mesh>
            <Anchor
              name="sd-reflector"
              position={[RX * 0.6, Y0 + RY * 0.5, z(RX * 0.6, Y0 + RY * 0.5) + 2]}
            />
          </Explode>
          {/* Arm from the bottom of the reflector to the LNB at the focus. */}
          <Wire
            points={[
              [0, Y0 - RY + 10, z(0, Y0 - RY) - 15],
              [0, -40, F * 0.45],
              [0, -30, F - 40],
            ]}
            radius={9}
            smooth
            material={{ preset: 'steel' }}
          />
          <Anchor name="sd-arm" position={[10, -30, F * 0.5]} />
          <Explode offset={[0, -60, 60]}>
            <group position={lnb} rotation={[toCentre, 0, 0]}>
              {/* Feed horn facing the reflector (local +Y), body and F connector behind. */}
              <mesh position={[0, 20, 0]}>
                <cylinderGeometry args={[27, 20, 40, 32]} />
                <Material preset="absBlack" />
              </mesh>
              <mesh position={[0, -25, 0]}>
                <boxGeometry args={[44, 60, 36]} />
                <Material preset="absBlack" />
              </mesh>
              <mesh position={[0, -62, 0]}>
                <cylinderGeometry args={[5, 5, 14, 16]} />
                <Material preset="brass" />
              </mesh>
              <Anchor name="sd-lnb" position={[24, 0, 0]} />
              <Wire
                points={[
                  [0, -68, 0],
                  [0, -110, 10],
                  [0, -150, 60],
                ]}
                radius={3.4}
                smooth
                material={{ preset: 'absBlack' }}
              />
              <Anchor name="sd-cable" position={[0, -120, 20]} />
            </group>
          </Explode>
        </group>
      </group>
    </group>
  );
}
