/**
 * Ceiling fan as sold in Brazil (127 V or 220 V, 3 to 5 blades, about
 * 1,3 m across): canopy at the ceiling hiding the junction box and the motor
 * capacitor, a downrod, and an outer-rotor single-phase motor: the stator
 * with its two windings is fixed to the rod, and the round housing turns
 * around it carrying the blade irons and the blades. An optional glass light
 * kit hangs below. The blades turn at the given rpm (slowed for viewing) in
 * the "ventilar" or "exaustar" sense. Exploded view: canopy lifted (the
 * capacitor shows), housing and blades lowered off the stator. Sizes in
 * millimetres, typical of 130 cm fans; no brand.
 */
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { DoubleSide, Shape, type Group } from 'three';
import { formatNumber } from '../core/format';
import { useReducedMotion } from '../core/motion';
import { Anchor, Explode } from '../core/view';
import { Material } from '../materials/Material';
import { getNoiseTexture } from '../materials/textures';
import { useDisposable } from '../shapes/Wire';
import type { PartAnnotation, PartMeta, PartProps } from '../types';
import { visualRps } from './_machine-shared';
import { lathe } from './_power-shared';

export type FanDirection = 'ventilar' | 'exaustar';

export interface CeilingFanProps {
  /** Blade speed (rpm); 0 is stopped. */
  rpm?: number;
  direction?: FanDirection;
  /** Number of blades: 3, 4 or 5. */
  blades?: number;
  /** Glass light kit under the motor. */
  light?: boolean;
  /** Light kit lamp on. */
  lightOn?: boolean;
}

const BLADES = [3, 4, 5];
/** Heights (y, mm) from the ceiling down. */
const CANOPY_H = 80;
const ROD_BOTTOM = -330;
const HOUSING_TOP = ROD_BOTTOM - 10;
const HOUSING_H = 96;
const HOUSING_R = 118;
const BLADE_LEN = 520;
const BLADE_ROOT = 150;
const PITCH = (12 * Math.PI) / 180;

const resolve = (props: PartProps) => {
  const p = { ...meta.defaults, ...props };
  return {
    rpm: Math.max(0, Number(p.rpm) || 0),
    direction: (p.direction === 'exaustar' ? 'exaustar' : 'ventilar') as FanDirection,
    blades: BLADES.includes(Number(p.blades)) ? Number(p.blades) : 4,
    light: p.light !== false,
    lightOn: p.lightOn === true,
  };
};

export const meta: PartMeta = {
  id: 'ceiling-fan',
  label: 'Ventilador de teto',
  category: 'saidas',
  summary:
    'Ventilador de teto com canopla, haste e motor de rotor externo: o estator fica preso na haste e a carcaça gira com as pás. O capacitor do motor fica escondido na canopla.',
  defaults: { rpm: 0, direction: 'ventilar', blades: 4, light: true, lightOn: false },
  controls: {
    rpm: { kind: 'number', label: 'Rotação', min: 0, max: 450, step: 10, unit: 'rpm' },
    direction: {
      kind: 'select',
      label: 'Sentido',
      options: [
        { value: 'ventilar', label: 'Ventilar (empurra o ar para baixo)' },
        { value: 'exaustar', label: 'Exaustar (puxa o ar para cima)' },
      ],
    },
    blades: {
      kind: 'select',
      label: 'Pás',
      options: BLADES.map((n) => ({ value: n, label: `${n} pás` })),
    },
    light: { kind: 'toggle', label: 'Luminária' },
    lightOn: { kind: 'toggle', label: 'Lâmpada acesa' },
  },
  annotations: (props) => {
    const p = resolve(props);
    const notes: PartAnnotation[] = [
      { at: [0, 0, 0], anchor: 'canopy', text: 'Canopla: esconde a caixa de ligação no teto' },
      {
        at: [0, 0, 0],
        anchor: 'cap',
        text: 'Capacitor do motor (ex.: 5 µF, 250 V CA)',
        exploded: true,
      },
      { at: [0, 0, 0], anchor: 'rod', text: 'Haste: deixa as pás longe do teto' },
      {
        at: [0, 0, 0],
        anchor: 'housing',
        text: 'Carcaça do motor: gira junto com as pás (rotor externo)',
      },
      {
        at: [0, 0, 0],
        anchor: 'stator',
        text: 'Estator preso à haste, com os dois enrolamentos',
        exploded: true,
      },
      {
        at: [0, 0, 0],
        anchor: 'blade',
        text:
          p.direction === 'ventilar'
            ? 'Pá inclinada: girando assim, empurra o ar para baixo'
            : 'Sentido invertido: a pá puxa o ar para cima (exaustar)',
      },
    ];
    if (p.light)
      notes.push({
        at: [0, 0, 0],
        anchor: 'light',
        text: 'Luminária com a lâmpada, num circuito separado',
      });
    return notes;
  },
  explode: true,
  cutaway: true,
  describe: (props) => {
    const p = resolve(props);
    const moving =
      p.rpm > 0 ? `girando a ${formatNumber(p.rpm)} rpm no sentido ${p.direction}` : 'parado';
    return `Ventilador de teto de ${p.blades} pás, ${moving}${p.light ? ', com luminária' : ''}.`;
  },
  view: [0.85, 0.55, 1],
  animated: (props) => resolve(props).rpm > 0,
};

/** Flat blade outline in its own plane (x along the blade, z across), mm. */
function bladeShape(): Shape {
  const s = new Shape();
  const w0 = 52;
  const w1 = 66;
  s.moveTo(0, -w0);
  s.lineTo(BLADE_LEN - 40, -w1);
  s.quadraticCurveTo(BLADE_LEN + 6, -w1 + 4, BLADE_LEN, 0);
  s.quadraticCurveTo(BLADE_LEN + 6, w1 - 4, BLADE_LEN - 40, w1);
  s.lineTo(0, w0);
  s.closePath();
  return s;
}

export default function CeilingFan(props: CeilingFanProps) {
  const p = resolve(props as PartProps);
  const reduced = useReducedMotion();
  const rotor = useRef<Group>(null);
  const rps = p.rpm > 0 ? (reduced ? Math.min(visualRps(p.rpm), 0.15) : visualRps(p.rpm)) : 0;
  // Seen from below, "ventilar" turns counter-clockwise (the usual default).
  const sense = p.direction === 'ventilar' ? -1 : 1;
  useFrame((_, dt) => {
    if (!rotor.current || rps === 0) return;
    rotor.current.rotation.y += sense * 2 * Math.PI * rps * Math.min(dt, 0.05);
  });

  const noise = getNoiseTexture();
  const canopy = useDisposable(
    () =>
      lathe(
        [
          [0, -CANOPY_H],
          [16, -CANOPY_H],
          [40, -CANOPY_H + 6],
          [66, -30],
          [78, -6],
          [80, 0],
          [0, 0],
        ],
        64,
      ),
    [],
  );
  const housing = useDisposable(
    () =>
      lathe(
        [
          [0, 0],
          [HOUSING_R - 30, 0],
          [HOUSING_R - 6, -8],
          [HOUSING_R, -26],
          [HOUSING_R, -HOUSING_H + 26],
          [HOUSING_R - 8, -HOUSING_H + 6],
          [HOUSING_R - 40, -HOUSING_H],
          [0, -HOUSING_H],
        ],
        72,
      ),
    [],
  );
  const switchCup = useDisposable(
    () =>
      lathe(
        [
          [0, 0],
          [78, 0],
          [74, -24],
          [52, -42],
          [0, -46],
        ],
        64,
      ),
    [],
  );
  const dome = useDisposable(
    () =>
      lathe(
        [
          [70, 0],
          [76, -20],
          [70, -62],
          [44, -96],
          [0, -106],
        ],
        64,
      ),
    [],
  );
  const bladeGeometry = useMemo(() => bladeShape(), []);

  const bladeAngles = Array.from({ length: p.blades }, (_, i) => (i * 2 * Math.PI) / p.blades);
  const motorY = HOUSING_TOP;

  return (
    <group>
      {/* Canopy with the capacitor and the junction behind it. */}
      <Explode offset={[0, 130, 0]}>
        <mesh geometry={canopy}>
          <Material preset="absWhite" clip color="#f2f1ec" roughness={0.35} cutColor="#d9d6cc" />
        </mesh>
        <Anchor name="canopy" position={[70, -30, 30]} />
      </Explode>
      <group position={[28, -46, 0]}>
        <mesh>
          <boxGeometry args={[34, 22, 18]} />
          <Material preset="absBlack" color="#1d1d20" roughness={0.45} />
        </mesh>
        <Anchor name="cap" position={[17, 6, 9]} />
        {/* Two leads to the terminal strip. */}
        <mesh position={[-24, 4, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[1.4, 1.4, 16, 8]} />
          <Material preset="pvc" color="#c4231c" />
        </mesh>
      </group>
      {/* Hanger bracket under the canopy. */}
      <mesh position={[0, -CANOPY_H + 6, 0]}>
        <cylinderGeometry args={[22, 26, 14, 32]} />
        <Material preset="steel" roughness={0.45} />
      </mesh>

      {/* Downrod. */}
      <mesh position={[0, (-CANOPY_H + ROD_BOTTOM) / 2, 0]}>
        <cylinderGeometry args={[11, 11, ROD_BOTTOM + CANOPY_H, 32]} />
        <Material preset="absWhite" color="#efeee9" roughness={0.3} />
      </mesh>
      <Anchor name="rod" position={[11, -200, 0]} />
      <mesh position={[0, ROD_BOTTOM + 4, 0]}>
        <cylinderGeometry args={[26, 30, 18, 32]} />
        <Material preset="absWhite" color="#efeee9" roughness={0.3} />
      </mesh>

      {/* Stator: laminated core with the copper windings, fixed to the rod. */}
      <group position={[0, motorY - HOUSING_H / 2, 0]}>
        <mesh>
          <cylinderGeometry args={[HOUSING_R - 34, HOUSING_R - 34, 38, 48]} />
          <Material preset="siliconSteel" roughnessMap={noise} />
        </mesh>
        {Array.from({ length: 16 }, (_, i) => {
          const a = (i * 2 * Math.PI) / 16;
          const r = HOUSING_R - 48;
          return (
            <mesh key={i} position={[r * Math.cos(a), 0, r * Math.sin(a)]} rotation={[0, -a, 0]}>
              <boxGeometry args={[16, 50, 12]} />
              <Material preset="magnetWire" color={i % 2 ? '#b4582c' : '#c46a35'} />
            </mesh>
          );
        })}
        <Anchor name="stator" position={[HOUSING_R - 40, 20, 0]} />
      </group>

      {/* Rotor: housing, blade irons and blades turn together. */}
      <Explode offset={[0, -260, 0]}>
        <group ref={rotor} position={[0, motorY, 0]}>
          <mesh geometry={housing}>
            <Material
              preset="absWhite"
              clip
              color="#f4f3ee"
              roughness={0.32}
              clearcoat={0.4}
              cutColor="#cfcabd"
              side={DoubleSide}
            />
          </mesh>
          {/* A ring of ventilation slots. */}
          {Array.from({ length: 24 }, (_, i) => {
            const a = (i * 2 * Math.PI) / 24;
            return (
              <mesh
                key={i}
                position={[
                  (HOUSING_R + 0.2) * Math.cos(a),
                  -HOUSING_H / 2,
                  (HOUSING_R + 0.2) * Math.sin(a),
                ]}
                rotation={[0, -a, 0]}
              >
                <boxGeometry args={[1, 22, 6]} />
                <Material preset="absDark" color="#5b5d61" roughness={0.6} />
              </mesh>
            );
          })}
          <Anchor name="housing" position={[HOUSING_R, -30, 0]} />
          {bladeAngles.map((a, i) => (
            <group key={i} rotation={[0, a, 0]}>
              {/* Blade iron: from under the housing out to the blade. */}
              <mesh position={[HOUSING_R + 4, -HOUSING_H + 8, 0]}>
                <boxGeometry args={[96, 6, 30]} />
                <Material preset="chrome" color="#d9dbde" roughness={0.18} />
              </mesh>
              <group position={[BLADE_ROOT, -HOUSING_H + 2, 0]} rotation={[PITCH, 0, 0]}>
                <mesh rotation={[Math.PI / 2, 0, 0]}>
                  <extrudeGeometry
                    args={[
                      bladeGeometry,
                      {
                        depth: 6,
                        bevelEnabled: true,
                        bevelSize: 1.2,
                        bevelThickness: 1,
                        bevelSegments: 2,
                      },
                    ]}
                  />
                  <Material
                    preset="lacquer"
                    color="#6f4527"
                    roughnessMap={noise}
                    roughness={0.5}
                    clearcoat={0.5}
                  />
                </mesh>
                {i === 0 && <Anchor name="blade" position={[BLADE_LEN * 0.7, 4, 0]} />}
              </group>
            </group>
          ))}
        </group>
      </Explode>

      {/* Switch cup and light kit (fixed to the stator). */}
      {p.light && (
        <Explode offset={[0, -420, 0]}>
          <group position={[0, motorY - HOUSING_H - 4, 0]}>
            <mesh geometry={switchCup}>
              <Material preset="absWhite" color="#f2f1ec" roughness={0.35} />
            </mesh>
            <mesh geometry={dome} position={[0, -40, 0]}>
              <Material
                preset="glass"
                color="#f6f4ee"
                transparent
                opacity={0.82}
                roughness={0.55}
                emissive={p.lightOn ? '#ffe8b0' : '#000000'}
                emissiveIntensity={p.lightOn ? 0.9 : 0}
              />
            </mesh>
            <Anchor name="light" position={[70, -70, 0]} />
          </group>
        </Explode>
      )}
    </group>
  );
}
