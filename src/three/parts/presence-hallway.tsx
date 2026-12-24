/**
 * Hallway with a ceiling presence sensor and a lamp (lesson 7.7): a person
 * walks through or stands still, the sensor's field of view is drawn as a
 * faint cone, and the window shows the time of day. The lamp is the scene's
 * own light, so at night the hallway is dark until the sensor sees movement.
 * Hallway of 4,2 × 1,5 × 2,6 m, front wall removed; adult of 1,72 m.
 */
import { useRef } from 'react';
import { DoubleSide, type Group } from 'three';
import { Anchor } from '../core/view';
import { Material } from '../materials/Material';
import { getNoiseTexture, useCanvasTexture } from '../materials/textures';
import type { PartMeta, PartProps } from '../types';
import { useSmooth } from './_em-kit';
import LampLed from './lamp-led';
import { AmbientLevel, Person, RoundedBox, useWoodTexture } from './_lesson-scene-kit';

type Mode = 'fora' | 'andando' | 'parado';
type Sky = 'dia' | 'tarde' | 'noite';

export interface PresenceHallwayProps {
  /** Position of the person along the hallway, 0 (left) to 1 (right). */
  x?: number;
  mode?: Mode;
  waving?: boolean;
  lit?: boolean;
  sky?: Sky;
  /** Movement seen right now: the sensor's little red light. */
  seeing?: boolean;
}

const L = 4200;
const D = 1500;
const H = 2600;
const SENSOR_X = 250;
const LAMP_X = -850;
const WALK = { from: -1750, to: 1850 };
const WINDOW = { x: 1330, y: 1500, w: 760, h: 900 };

const LEVEL: Record<Sky, number> = { dia: 0.95, tarde: 0.42, noite: 0.1 };
const SKY_TEXT: Record<Sky, string> = { dia: 'de dia', tarde: 'no fim de tarde', noite: 'à noite' };

const read = (props: PartProps) => {
  const p = { ...meta.defaults, ...props };
  const mode: Mode = p.mode === 'andando' || p.mode === 'parado' ? p.mode : 'fora';
  const sky: Sky = p.sky === 'dia' || p.sky === 'tarde' ? p.sky : 'noite';
  return {
    x: Math.max(0, Math.min(1, Number(p.x) || 0)),
    mode,
    sky,
    waving: p.waving === true,
    lit: p.lit === true,
    seeing: p.seeing === true,
  };
};

export const meta: PartMeta = {
  id: 'presence-hallway',
  label: 'Corredor com sensor de presença',
  category: 'sensores',
  summary:
    'Corredor de uma casa com lâmpada e sensor de presença no teto, uma pessoa que atravessa e a janela mostrando a hora do dia.',
  defaults: { x: 0.45, mode: 'andando', waving: false, lit: true, sky: 'noite', seeing: true },
  controls: {
    x: { kind: 'number', label: 'Posição da pessoa', min: 0, max: 1, step: 0.01 },
    mode: {
      kind: 'select',
      label: 'Pessoa',
      options: [
        { value: 'fora', label: 'Fora do corredor' },
        { value: 'andando', label: 'Andando' },
        { value: 'parado', label: 'Parada' },
      ],
    },
    waving: { kind: 'toggle', label: 'Acenando' },
    lit: { kind: 'toggle', label: 'Lâmpada acesa' },
    sky: {
      kind: 'select',
      label: 'Hora do dia',
      options: [
        { value: 'dia', label: 'Dia' },
        { value: 'tarde', label: 'Fim de tarde' },
        { value: 'noite', label: 'Noite' },
      ],
    },
    seeing: { kind: 'toggle', label: 'Sensor vendo movimento' },
  },
  annotations: [
    { at: [SENSOR_X, H - 90, 0], text: 'Sensor de presença (PIR): vê calor em movimento' },
    { at: [LAMP_X, H - 330, 0], text: 'Lâmpada ligada na saída do sensor' },
    { at: [SENSOR_X + 720, 900, 0], text: 'Campo de visão do sensor' },
    { at: [WINDOW.x, WINDOW.y, -D / 2], text: 'Luz do dia: o ajuste LUX compara com ela' },
  ],
  describe: (props) => {
    const p = read(props);
    const person =
      p.mode === 'fora'
        ? 'Ninguém no corredor.'
        : p.mode === 'andando'
          ? 'Uma pessoa atravessa o corredor.'
          : `Uma pessoa está parada${p.waving ? ', acenando com a mão' : ''}.`;
    return `Corredor ${SKY_TEXT[p.sky]}, com um sensor de presença no teto. ${person} A lâmpada está ${p.lit ? 'acesa' : 'apagada'}.`;
  },
  view: [0.1, 0.16, 1.4],
  stage: { margin: 1.08 },
  ground: 'nenhum',
  animated: (props) => read(props).mode === 'andando' || read(props).waving,
};

/** Sky, sun or moon, and the roofs across the street. */
function useSkyTexture(sky: Sky) {
  return useCanvasTexture(
    (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      const stops: Record<Sky, [string, string]> = {
        dia: ['#4f9be0', '#cfe6f6'],
        tarde: ['#3c4a86', '#f29a5a'],
        noite: ['#070b1c', '#1a2444'],
      };
      g.addColorStop(0, stops[sky][0]);
      g.addColorStop(1, stops[sky][1]);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      if (sky === 'noite') {
        let seed = 5;
        ctx.fillStyle = '#dfe6ff';
        for (let i = 0; i < 40; i++) {
          seed = (seed * 16807) % 2147483647;
          const x = (seed % 1000) / 1000;
          seed = (seed * 16807) % 2147483647;
          ctx.fillRect(x * w, ((seed % 1000) / 1000) * h * 0.6, 2, 2);
        }
        ctx.fillStyle = '#f3f0dc';
        ctx.beginPath();
        ctx.arc(w * 0.68, h * 0.24, w * 0.08, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0c1228';
        ctx.beginPath();
        ctx.arc(w * 0.715, h * 0.225, w * 0.07, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = sky === 'dia' ? '#fffbe6' : '#ffd58a';
        ctx.beginPath();
        ctx.arc(w * 0.7, h * (sky === 'dia' ? 0.2 : 0.62), w * 0.08, 0, Math.PI * 2);
        ctx.fill();
      }
      // Roofs.
      ctx.fillStyle = sky === 'dia' ? '#8d5a44' : sky === 'tarde' ? '#4a2f38' : '#0a0d18';
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(0, h * 0.84);
      ctx.lineTo(w * 0.24, h * 0.72);
      ctx.lineTo(w * 0.5, h * 0.85);
      ctx.lineTo(w * 0.5, h * 0.8);
      ctx.lineTo(w * 0.8, h * 0.7);
      ctx.lineTo(w, h * 0.78);
      ctx.lineTo(w, h);
      ctx.fill();
    },
    `sky|${sky}`,
    { width: 256, height: 320 },
  );
}

export default function PresenceHallway(props: PresenceHallwayProps) {
  const p = read(props as PartProps);
  const noise = getNoiseTexture();
  const wood = useWoodTexture('#94633d');
  const sky = useSkyTexture(p.sky);
  const person = useRef<Group>(null);
  useSmooth(
    [WALK.from + (WALK.to - WALK.from) * p.x],
    ([x]) => {
      if (person.current) person.current.position.x = x!;
    },
    14,
  );
  const coneH = H - 150;

  return (
    <group>
      <AmbientLevel level={Math.max(LEVEL[p.sky], p.lit ? 0.4 : 0)} />

      {/* Floor, back wall, end walls and the ceiling slab. */}
      <mesh position={[0, -30, 0]} receiveShadow>
        <boxGeometry args={[L, 60, D]} />
        <Material color="#ffffff" map={wood} roughness={0.4} clearcoat={0.35} />
      </mesh>
      <mesh position={[0, H / 2, -D / 2 - 40]} receiveShadow>
        <boxGeometry args={[L, H, 80]} />
        <Material color="#e7ddc8" roughness={0.94} roughnessMap={noise} />
      </mesh>
      <mesh position={[0, H + 30, -D / 4]}>
        <boxGeometry args={[L, 60, D / 2 + 80]} />
        <Material color="#f4f1ea" roughness={0.95} />
      </mesh>
      <mesh position={[0, 55, -D / 2 + 9]}>
        <boxGeometry args={[L, 110, 18]} />
        <Material preset="absWhite" />
      </mesh>

      {/* Door, picture and window on the back wall. */}
      <group position={[-1450, 0, -D / 2]}>
        <RoundedBox size={[920, 2160, 50]} radius={8} position={[0, 1080, 10]}>
          <Material preset="absWhite" roughness={0.5} />
        </RoundedBox>
        <RoundedBox size={[800, 2090, 40]} radius={4} position={[0, 1045, 26]}>
          <Material color="#8a5a37" roughness={0.45} clearcoat={0.4} />
        </RoundedBox>
        {[1530, 560].map((y) => (
          <RoundedBox
            key={y}
            size={[560, y === 1530 ? 860 : 760, 14]}
            radius={5}
            position={[0, y, 48]}
          >
            <Material color="#7c4e2e" roughness={0.45} clearcoat={0.4} />
          </RoundedBox>
        ))}
        <mesh position={[330, 1030, 78]} rotation={[0, 0, Math.PI / 2]}>
          <capsuleGeometry args={[11, 100, 6, 16]} />
          <Material preset="brushedAluminum" />
        </mesh>
      </group>
      <group position={[-80, 1560, -D / 2 + 14]}>
        <RoundedBox size={[620, 460, 28]} radius={6}>
          <Material color="#2b2c30" roughness={0.5} />
        </RoundedBox>
        <mesh position={[0, 0, 15]}>
          <planeGeometry args={[540, 380]} />
          <Material color="#c9b48c" roughness={0.9} roughnessMap={noise} />
        </mesh>
        <mesh position={[-60, -20, 16]}>
          <circleGeometry args={[110, 48]} />
          <Material color="#b5543a" roughness={0.9} />
        </mesh>
        <mesh position={[90, 30, 17]}>
          <circleGeometry args={[70, 48]} />
          <Material color="#2f5f73" roughness={0.9} />
        </mesh>
      </group>
      <group position={[WINDOW.x, WINDOW.y, -D / 2 + 4]}>
        <RoundedBox size={[WINDOW.w + 90, WINDOW.h + 90, 60]} radius={8}>
          <Material preset="absWhite" roughness={0.45} />
        </RoundedBox>
        <mesh position={[0, 0, 32]}>
          <planeGeometry args={[WINDOW.w, WINDOW.h]} />
          <Material
            color="#000000"
            roughness={0.12}
            emissive="#ffffff"
            emissiveMap={sky}
            emissiveIntensity={p.sky === 'dia' ? 1.25 : 0.85}
          />
        </mesh>
        <mesh position={[0, 0, 40]}>
          <boxGeometry args={[34, WINDOW.h, 24]} />
          <Material preset="absWhite" />
        </mesh>
        <mesh position={[0, 90, 40]}>
          <boxGeometry args={[WINDOW.w, 30, 24]} />
          <Material preset="absWhite" />
        </mesh>
      </group>

      {/* Lamp in a ceiling socket. */}
      <group position={[LAMP_X, H, 0]}>
        <mesh position={[0, -22, 0]}>
          <cylinderGeometry args={[62, 70, 44, 40]} />
          <Material preset="ceramicWhite" />
        </mesh>
        <group position={[0, -40, 0]} rotation={[Math.PI, 0, 0]} scale={1.8}>
          <LampLed watts={9} brightness={p.lit ? 1 : 0} colorTemperature={4000} />
        </group>
        <pointLight
          position={[0, -420, 160]}
          color="#ffeccb"
          intensity={p.lit ? 4.2e6 : 0}
          distance={7000}
          decay={2}
        />
      </group>

      {/* The sensor and what it sees. */}
      <group position={[SENSOR_X, H, 0]}>
        <mesh position={[0, -16, 0]}>
          <cylinderGeometry args={[88, 94, 32, 48]} />
          <Material preset="absWhite" />
        </mesh>
        <mesh position={[0, -30, 0]} rotation={[Math.PI, 0, 0]}>
          <sphereGeometry args={[64, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <Material color="#f7f7f2" roughness={0.5} transparent opacity={0.92} flatShading />
        </mesh>
        <mesh position={[68, -34, 30]}>
          <sphereGeometry args={[8, 16, 12]} />
          <Material
            color={p.seeing ? '#ff3020' : '#4a1512'}
            emissive="#ff2010"
            emissiveIntensity={p.seeing ? 6 : 0}
          />
        </mesh>
        <mesh position={[0, -60 - coneH / 2, 0]} renderOrder={4}>
          <cylinderGeometry args={[60, 1350, coneH, 48, 1, true]} />
          <meshBasicMaterial
            color={p.seeing ? '#ff6a4a' : '#5aa2ff'}
            transparent
            opacity={p.seeing ? 0.09 : 0.07}
            depthWrite={false}
            side={DoubleSide}
          />
        </mesh>
        <Anchor name="sensor" position={[0, -90, 0]} />
      </group>

      <group ref={person} visible={p.mode !== 'fora'}>
        <Person walking={p.mode === 'andando'} waving={p.waving} />
      </group>
    </group>
  );
}
