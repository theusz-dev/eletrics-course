/**
 * Lesson 13.4: a TV on its stand and a remote pointed at it. The TV obeys the
 * commands (channel, volume, mute, power); the infrared LED only shows when
 * seen through a phone camera. No brand on either.
 */
import { DoubleSide } from 'three';
import { emission, GlowSprite } from '../fx/glow';
import { Material } from '../materials/Material';
import { FONT_SANS, fitText, useCanvasTexture } from '../materials/textures';
import type { PartMeta, PartProps } from '../types';
import { Plant } from './_scene-furniture';
import { PilotLed, Shadowed, Slab, Sun } from './_scene-kit';

export interface TvRemoteProps {
  on?: boolean;
  channel?: number;
  volume?: number;
  muted?: boolean;
  /** The LED is blinking a message. */
  sending?: boolean;
  /** Seen through a phone camera, which is sensitive to near infrared. */
  camera?: boolean;
}

const resolve = (props: PartProps) => {
  const p = { ...meta.defaults, ...props };
  return {
    on: p.on !== false,
    channel: Math.max(1, Math.round(Number(p.channel) || 1)),
    volume: Math.min(20, Math.max(0, Math.round(Number(p.volume) || 0))),
    muted: p.muted === true,
    sending: p.sending === true,
    camera: p.camera === true,
  };
};

export const meta: PartMeta = {
  id: 'scene-tv-remote',
  label: 'TV e controle infravermelho',
  category: 'cenas',
  summary:
    'TV na estante e o controle remoto apontado para ela: a tela obedece aos comandos e o LED infravermelho só aparece pela câmera do celular.',
  defaults: { on: true, channel: 4, volume: 8, muted: false, sending: false, camera: false },
  controls: {
    on: { kind: 'toggle', label: 'TV ligada' },
    channel: { kind: 'number', label: 'Canal', min: 1, max: 13, step: 1 },
    volume: { kind: 'number', label: 'Volume', min: 0, max: 20, step: 1 },
    muted: { kind: 'toggle', label: 'Mudo' },
    sending: { kind: 'toggle', label: 'LED transmitindo' },
    camera: { kind: 'toggle', label: 'Visto pela câmera do celular' },
  },
  annotations: [
    { at: [430, 545, 44], text: 'Receptor infravermelho, atrás da janela escura' },
    { at: [250, 560, 780], text: 'LED infravermelho na ponta do controle (controle ampliado)' },
  ],
  describe: (props) => {
    const p = resolve(props);
    const led = !p.sending
      ? 'O LED do controle está apagado.'
      : p.camera
        ? 'Pela câmera do celular, o LED do controle aparece aceso, em lilás.'
        : 'O LED do controle está transmitindo, mas a olho nu parece apagado.';
    return `TV ${p.on ? `ligada no canal ${p.channel}, ${p.muted ? 'sem som' : `volume ${p.volume}`}` : 'desligada'}. ${led}`;
  },
  view: [0.42, 0.3, 1],
  stage: {
    environment: 'interno',
    environmentIntensity: 0.45,
    background: '#c9ccd2',
    surface: false,
    margin: 0.84,
  },
};

const SKIES = ['#2b6cb0', '#c05621', '#2f855a', '#6b46c1', '#b83280'];

function drawScreen(p: ReturnType<typeof resolve>) {
  return (c: CanvasRenderingContext2D, w: number, h: number) => {
    const sky = c.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, SKIES[p.channel % SKIES.length]!);
    sky.addColorStop(1, '#f6d9a8');
    c.fillStyle = sky;
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#fff3c4';
    c.beginPath();
    c.arc(w * (0.2 + ((p.channel * 0.17) % 0.6)), h * 0.46, h * 0.1, 0, 7);
    c.fill();
    // Two ranges of hills, different on each channel.
    for (const [k, color] of [
      [0, '#3c5a4c'],
      [1, '#22352d'],
    ] as const) {
      c.fillStyle = color;
      c.beginPath();
      c.moveTo(0, h);
      for (let x = 0; x <= w; x += 8)
        c.lineTo(
          x,
          h * (0.66 + k * 0.13) - Math.sin(x / (90 + k * 50) + p.channel * (1.7 + k)) * h * 0.08,
        );
      c.lineTo(w, h);
      c.fill();
    }
    c.fillStyle = '#ffffff';
    fitText(c, `CANAL ${p.channel}`, w * 0.85, h * 0.12, w * 0.24, h * 0.09, {
      weight: 800,
      family: FONT_SANS,
    });
    c.fillStyle = 'rgba(10,12,16,0.72)';
    c.fillRect(w * 0.05, h * 0.86, w * 0.5, h * 0.09);
    c.fillStyle = p.muted ? '#ff7a66' : '#ffffff';
    if (p.muted)
      fitText(c, 'SEM SOM', w * 0.3, h * 0.905, w * 0.3, h * 0.06, {
        weight: 800,
        family: FONT_SANS,
      });
    else
      for (let i = 0; i < 20; i++) {
        c.globalAlpha = i < p.volume ? 1 : 0.25;
        c.fillRect(w * (0.065 + i * 0.0238), h * 0.88, w * 0.016, h * 0.05);
      }
    c.globalAlpha = 1;
  };
}

function Remote({ glow }: { glow: number }) {
  return (
    <group>
      <Slab size={[120, 44, 440]} radius={20} color="#1d1e21" roughness={0.42} />
      <Slab
        size={[70, 30, 14]}
        position={[0, 0, -218]}
        radius={6}
        color="#2a0f14"
        roughness={0.1}
      />
      <mesh position={[0, 0, -228]}>
        <sphereGeometry args={[11, 24, 16]} />
        <Material color="#d9cfe6" roughness={0.15} {...emission('#c58bff', glow, 6)} />
      </mesh>
      <GlowSprite color="#c58bff" intensity={glow} size={190} position={[0, 0, -236]} />
      <mesh position={[0, 24, -160]}>
        <cylinderGeometry args={[17, 17, 8, 32]} />
        <Material color="#d13a2c" roughness={0.5} />
      </mesh>
      {Array.from({ length: 12 }, (_, i) => (
        <Slab
          key={i}
          size={[24, 8, 17]}
          position={[(i % 3) * 34 - 34, 24, -96 + Math.floor(i / 3) * 36]}
          radius={5}
          color="#b9bdc4"
          roughness={0.6}
        />
      ))}
      {[-1, 1].map((s) => (
        <Slab
          key={s}
          size={[26, 9, 78]}
          position={[s * 28, 24, 100]}
          radius={10}
          color="#b9bdc4"
          roughness={0.6}
        />
      ))}
    </group>
  );
}

export default function TvRemote(props: TvRemoteProps) {
  const p = resolve(props as PartProps);
  const screen = useCanvasTexture(drawScreen(p), `tv-${p.channel}-${p.muted ? 'mudo' : p.volume}`, {
    width: 1024,
    height: 576,
    fonts: [`800 40px ${FONT_SANS}`],
  });
  const glow = p.sending && p.camera ? 1 : 0;
  return (
    <Shadowed>
      <Slab size={[2100, 40, 1500]} position={[0, -20, 420]} finish="tacos" />
      <Slab size={[2100, 1500, 60]} position={[0, 750, -300]} finish="reboco" color="#dfe3e4" />
      <Slab
        size={[1500, 360, 420]}
        position={[0, 220, -50]}
        radius={8}
        finish="madeira"
        color="#d8b48c"
      />
      {[-1, 0, 1].map((i) => (
        <Slab
          key={i}
          size={[482, 300, 14]}
          position={[i * 492, 220, 164]}
          radius={3}
          color="#f0eee8"
          roughness={0.45}
        />
      ))}
      <Slab
        size={[420, 16, 220]}
        position={[0, 408, -20]}
        radius={6}
        color="#1a1b1e"
        roughness={0.4}
      />
      <Slab size={[70, 90, 40]} position={[0, 455, -40]} color="#1a1b1e" roughness={0.4} />
      <Slab
        size={[1160, 690, 46]}
        position={[0, 850, -20]}
        radius={10}
        color="#101113"
        roughness={0.35}
      />
      <mesh position={[0, 862, 3.8]}>
        <planeGeometry args={[1120, 630]} />
        {p.on ? (
          <meshBasicMaterial map={screen} toneMapped={false} />
        ) : (
          <Material color="#08090b" roughness={0.12} clearcoat={0.6} />
        )}
      </mesh>
      <Slab
        size={[90, 16, 8]}
        position={[430, 520, 4]}
        radius={3}
        color="#3a0f14"
        roughness={0.15}
      />
      <PilotLed position={[500, 520, 8]} on={!p.on} color="#ff3b22" size={5} />
      {/* Always mounted: changing the number of lights recompiles every material. */}
      <pointLight position={[0, 860, 420]} color="#dfe8ff" intensity={p.on ? 3.2e5 : 0} />
      <Plant position={[-880, 0, 60]} h={820} />
      {/* The remote is about twice its size, held up towards the receiver. */}
      <group position={[250, 480, 1010]} rotation={[0.16, -0.18, 0]}>
        <Remote glow={glow} />
      </group>
      {glow > 0 && (
        <mesh position={[340, 520, 400]} rotation={[Math.PI / 2 + 0.05, 0, 0.24]}>
          <coneGeometry args={[95, 740, 32, 1, true]} />
          <meshBasicMaterial
            color="#c58bff"
            transparent
            opacity={0.16}
            side={DoubleSide}
            depthWrite={false}
          />
        </mesh>
      )}
      <Sun from={[1500, 2800, 2600]} target={[0, 500, 200]} radius={1700} intensity={1.7} />
    </Shadowed>
  );
}
