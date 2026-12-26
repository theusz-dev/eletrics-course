/**
 * Synchronous generator of a hydro plant, vertical shaft, the kind that sits
 * on top of a Francis turbine: a laminated steel stator ring with the
 * three-phase winding in its slots (the copper end turns show above and below),
 * and inside it the rotor, a spider on the shaft carrying a rim with salient
 * poles, each an iron core wound with its field coil. The field current
 * reaches the coils through slip rings on top. Typical proportions of a few
 * megawatts: rotor of 3 m, stator 3,8 m across and 1,1 m tall.
 *
 * `poles` sets the number of poles, and so the speed at 60 Hz
 * (n = 120·f/p). `running` turns the rotor. The exploded view lifts the
 * rotor out of the stator; the cutaway opens the stator.
 */
import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { DoubleSide, type Group } from 'three';
import { formatNumber } from '../core/format';
import { useReducedMotion } from '../core/motion';
import { Anchor, Explode } from '../core/view';
import { Material } from '../materials/Material';
import type { PartMeta, PartProps } from '../types';

export interface HydroGeneratorProps {
  poles?: number;
  running?: boolean;
}

const BASE_Y = 0;
const CORE_Y = 900;
const CORE_H = 1100;
const ROTOR_R = 1500;
const GAP = 25;
const STATOR_IN = ROTOR_R + GAP;
const STATOR_OUT = 1900;

const resolve = (props: PartProps) => {
  const p = { ...meta.defaults, ...props };
  const poles = Math.round(Math.min(Math.max(Number(p.poles), 8), 48) / 2) * 2;
  return { poles, running: p.running === true };
};

export const meta: PartMeta = {
  id: 'hydro-generator',
  label: 'Gerador de hidrelétrica',
  category: 'energia',
  summary:
    'Gerador síncrono de eixo vertical: estator com o enrolamento trifásico e rotor de polos salientes, cada polo com a sua bobina de campo.',
  defaults: { poles: 24, running: false },
  controls: {
    poles: { kind: 'number', label: 'Número de polos', min: 8, max: 48, step: 2 },
    running: { kind: 'toggle', label: 'Girando' },
  },
  annotations: [
    { at: [0, 0, 0], anchor: 'hg-stator', text: 'Estator: chapas de aço empilhadas' },
    { at: [0, 0, 0], anchor: 'hg-winding', text: 'Cabeças de bobina do enrolamento trifásico' },
    {
      at: [0, 0, 0],
      anchor: 'hg-pole',
      text: 'Polo saliente com a bobina de campo',
      exploded: true,
    },
    { at: [0, 0, 0], anchor: 'hg-rings', text: 'Anéis coletores: a corrente de campo entra aqui' },
    { at: [0, 0, 0], anchor: 'hg-shaft', text: 'Eixo: desce até o rotor da turbina' },
  ],
  explode: true,
  cutaway: true,
  cut: { normal: [0, 0, -1], through: [0, 0, 0] },
  describe: (props) => {
    const p = resolve(props);
    const rpm = 7200 / p.poles;
    return `Gerador síncrono de eixo vertical com rotor de 3 m e ${p.poles} polos salientes, cada um com a sua bobina de campo, dentro de um estator de chapas de aço com o enrolamento trifásico. Com ${p.poles} polos, gira a ${formatNumber(Math.round(rpm * 10) / 10, 4)} rpm para dar 60 Hz.`;
  },
  view: [0.75, 0.8, 1],
  ground: 'nenhum',
  animated: (p) => p.running === true,
};

export default function HydroGenerator(props: HydroGeneratorProps) {
  const p = resolve(props as PartProps);
  const reduced = useReducedMotion();
  const rotor = useRef<Group>(null);
  const rpm = 7200 / p.poles;
  useFrame((_, dt) => {
    if (!rotor.current || !p.running) return;
    // True speed is slow already: a 24-pole machine makes 5 turns per second.
    const rps = reduced ? 0.05 : Math.min(rpm / 60, 2) * 0.25;
    rotor.current.rotation.y -= 2 * Math.PI * rps * Math.min(dt, 0.05);
  });
  const poleArc = (2 * Math.PI * ROTOR_R) / p.poles;
  const poleW = Math.min(poleArc * 0.62, 420);
  const steel = (
    <Material preset="siliconSteel" color="#7d8790" roughness={0.45} clip side={DoubleSide} />
  );

  return (
    <group>
      {/* Foundation ring and lower bracket. */}
      <mesh position={[0, BASE_Y + 150, 0]}>
        <cylinderGeometry args={[STATOR_OUT + 150, STATOR_OUT + 200, 300, 64, 1, true]} />
        <Material preset="steel" color="#56606a" roughness={0.6} clip side={DoubleSide} />
      </mesh>
      {/* Stator: outer frame, laminated core with slots suggested by ribs, end turns. */}
      <group position={[0, CORE_Y, 0]}>
        <mesh>
          <cylinderGeometry args={[STATOR_OUT, STATOR_OUT, CORE_H, 96, 1, true]} />
          <Material preset="steel" color="#3f6f8f" roughness={0.5} clip side={DoubleSide} />
        </mesh>
        <mesh>
          <cylinderGeometry args={[STATOR_IN, STATOR_IN, CORE_H, 96, 1, true]} />
          {steel}
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[0, (s * CORE_H) / 2, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <ringGeometry args={[STATOR_IN, STATOR_OUT, 96]} />
            {steel}
          </mesh>
        ))}
        {[-1, 1].map((s) => (
          <mesh
            key={`w${s}`}
            position={[0, s * (CORE_H / 2 + 90), 0]}
            rotation={[Math.PI / 2, 0, 0]}
          >
            <torusGeometry args={[STATOR_IN + 110, 80, 16, 96]} />
            <Material preset="copper" color="#b5652e" roughness={0.45} clip />
          </mesh>
        ))}
        <Anchor name="hg-stator" position={[STATOR_OUT, CORE_H * 0.2, 0]} />
        <Anchor name="hg-winding" position={[0, CORE_H / 2 + 160, STATOR_IN + 110]} />
      </group>
      {/* Rotor, spider, shaft and slip rings. */}
      <Explode offset={[0, 2200, 0]}>
        <group position={[0, CORE_Y, 0]} ref={rotor}>
          <mesh>
            <cylinderGeometry args={[ROTOR_R - 260, ROTOR_R - 260, CORE_H, 64, 1, true]} />
            <Material preset="steel" color="#4c565e" roughness={0.5} side={DoubleSide} />
          </mesh>
          {/* Spider arms. */}
          {Array.from({ length: 6 }, (_, k) => (
            <mesh key={k} rotation={[0, (k / 6) * Math.PI * 2, 0]} position={[0, 0, 0]}>
              <boxGeometry args={[(ROTOR_R - 260) * 2, CORE_H * 0.8, 60]} />
              <Material preset="steel" color="#4c565e" roughness={0.5} />
            </mesh>
          ))}
          {/* Salient poles: core, pole shoe and the field coil around the core. */}
          {Array.from({ length: p.poles }, (_, k) => {
            const a = (k / p.poles) * Math.PI * 2;
            return (
              <group key={k} rotation={[0, a, 0]}>
                <mesh position={[ROTOR_R - 160, 0, 0]}>
                  <boxGeometry args={[200, CORE_H, poleW * 0.62]} />
                  <Material preset="siliconSteel" color="#8a939b" roughness={0.45} />
                </mesh>
                <mesh position={[ROTOR_R - 35, 0, 0]}>
                  <boxGeometry args={[50, CORE_H, poleW]} />
                  <Material preset="siliconSteel" color="#8a939b" roughness={0.4} />
                </mesh>
                <mesh position={[ROTOR_R - 170, 0, 0]}>
                  <boxGeometry args={[150, CORE_H + 80, poleW * 0.62 + 70]} />
                  <Material preset="copper" color="#b87333" roughness={0.4} />
                </mesh>
                {k === 0 && <Anchor name="hg-pole" position={[ROTOR_R, CORE_H / 2, 0]} />}
              </group>
            );
          })}
          <mesh position={[0, 700, 0]}>
            <cylinderGeometry args={[180, 180, 2400, 32]} />
            <Material preset="steel" roughness={0.25} />
          </mesh>
          {[0, 1].map((k) => (
            <mesh key={k} position={[0, CORE_H / 2 + 700 + k * 110, 0]}>
              <cylinderGeometry args={[240, 240, 70, 40]} />
              <Material preset="copper" color="#c08a55" roughness={0.3} />
            </mesh>
          ))}
          <Anchor name="hg-rings" position={[240, CORE_H / 2 + 760, 0]} />
          <Anchor name="hg-shaft" position={[180, -CORE_H / 2 - 120, 0]} />
        </group>
      </Explode>
    </group>
  );
}
