/**
 * Eight bits you can touch (lesson 11.1): an 8-way DIP switch, one LED per
 * bit with its weight printed under it, a decoder chip and three digits with
 * the decimal value. The switches read left to right like the number:
 * position 1 is the bit of weight 128.
 */
import { Material } from '../materials/Material';
import { FONT_SANS, fitText, useCanvasTexture } from '../materials/textures';
import type { PartMeta, PartProps } from '../types';
import DipSwitch, { DIP_SWITCH_SEAT } from './dip-switch';
import IcDip from './ic-dip';
import Led from './led';
import SevenSegment from './seven-segment';
import { RoundedBox } from './_lesson-scene-kit';

export interface ByteBoardProps {
  /** Eight characters, the most significant bit first ("00000101"). */
  bits?: string;
}

const W = 100;
const D = 74;
const T = 1.6;
const FEET = 5;
const TOP = FEET + T;
const LED_Z = 2;
const DIP_Z = 26;
const LED_PITCH = 10.5;
const WEIGHTS = [128, 64, 32, 16, 8, 4, 2, 1];
const ledX = (k: number) => (k - 3.5) * LED_PITCH;
const dipX = (k: number) => (k - 3.5) * 2.54;

const bitsOf = (props: PartProps) =>
  String({ ...meta.defaults, ...props }.bits)
    .replace(/[^01]/g, '')
    .padStart(8, '0')
    .slice(-8);

export const meta: PartMeta = {
  id: 'byte-board',
  label: 'Placa de um byte',
  category: 'saidas',
  summary:
    'Oito chaves, oito LEDs com os pesos de 128 a 1 e um display que mostra em decimal o número formado pelos bits.',
  defaults: { bits: '00000101' },
  controls: { bits: { kind: 'text', label: 'Bits (o maior primeiro)', maxLength: 8 } },
  annotations: [
    { at: [ledX(0), TOP + 9, LED_Z], text: 'Bit mais significativo: peso 128' },
    { at: [ledX(7), TOP + 9, LED_Z], text: 'Bit menos significativo: peso 1' },
    { at: [0, TOP + 6, DIP_Z], text: 'Uma chave por bit: para cima vale 1 (5 V)' },
    { at: [30, TOP + 9, -23], text: 'O mesmo número em decimal' },
  ],
  describe: (props) => {
    const bits = bitsOf(props);
    return `Placa com oito chaves e oito LEDs mostrando o número binário ${bits}; o display marca ${parseInt(bits, 2)}.`;
  },
  view: [0.12, 1.15, 1],
  stage: { margin: 1.08 },
};

export default function ByteBoard(props: ByteBoardProps) {
  const bits = bitsOf(props as PartProps);
  const value = String(parseInt(bits, 2)).padStart(3, ' ');
  const face = useCanvasTexture(
    (ctx, w, h) => {
      const s = w / W;
      const x = (mm: number) => (mm + W / 2) * s;
      const y = (mm: number) => (mm + D / 2) * s;
      ctx.fillStyle = '#0d5a38';
      ctx.fillRect(0, 0, w, h);
      // Copper under the solder mask, a shade lighter.
      ctx.strokeStyle = '#1c7a4e';
      ctx.lineWidth = 0.7 * s;
      ctx.lineJoin = 'round';
      for (let k = 0; k < 8; k++) {
        const bend = LED_Z + 13 - Math.abs(k - 3.5) * 1.1 + 1;
        ctx.beginPath();
        ctx.moveTo(x(dipX(k)), y(DIP_Z - 3.8));
        ctx.lineTo(x(dipX(k)), y(bend + 2));
        ctx.lineTo(x(ledX(k) + 1.27), y(bend));
        ctx.lineTo(x(ledX(k) + 1.27), y(LED_Z));
        ctx.lineTo(x(ledX(k) + 1.27), y(LED_Z - 6));
        ctx.lineTo(x(-40 + k * 3.6), y(LED_Z - 10));
        ctx.lineTo(x(-40 + k * 3.6), y(-23));
        ctx.stroke();
      }
      for (const z of [-28, -25, -22, -19]) {
        ctx.beginPath();
        ctx.moveTo(x(-10), y(z));
        ctx.lineTo(x(42), y(z));
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(240,244,238,0.9)';
      ctx.lineWidth = 0.35 * s;
      ctx.strokeRect(x(-W / 2 + 1.6), y(-D / 2 + 1.6), (W - 3.2) * s, (D - 3.2) * s);
      ctx.fillStyle = '#f3f6f1';
      WEIGHTS.forEach((weight, k) => {
        ctx.beginPath();
        ctx.arc(x(ledX(k)), y(LED_Z), 3.7 * s, 0, Math.PI * 2);
        ctx.stroke();
        fitText(ctx, String(weight), x(ledX(k)), y(LED_Z + 7.6), 9.4 * s, 5 * s, {
          weight: 700,
          family: FONT_SANS,
        });
      });
      const small = (text: string, mx: number, mz: number, width: number) =>
        fitText(ctx, text, x(mx), y(mz), width * s, 3 * s, { weight: 600, family: FONT_SANS });
      small('BITS', -20, DIP_Z, 12);
      small('5 V = 1', 24, DIP_Z - 2, 16);
      small('0 V = 0', 24, DIP_Z + 2.4, 16);
      small('DECIMAL', 25, -10.6, 18);
    },
    'byte-board',
    { width: 2000, height: 1480, fonts: [`700 40px ${FONT_SANS}`] },
  );

  return (
    <group>
      <RoundedBox size={[W, T, D]} radius={0.5} position={[0, FEET + T / 2, 0]}>
        <Material color="#0b4a2f" roughness={0.4} />
      </RoundedBox>
      <mesh position={[0, TOP + 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[W - 1, D - 1]} />
        <Material color="#ffffff" map={face} roughness={0.32} clearcoat={0.5} />
      </mesh>
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sz) => (
          <group key={`${sx}${sz}`} position={[sx * (W / 2 - 5), 0, sz * (D / 2 - 5)]}>
            <mesh position={[0, FEET / 2, 0]}>
              <cylinderGeometry args={[2.8, 2.8, FEET, 6]} />
              <Material preset="brass" />
            </mesh>
            <mesh position={[0, TOP + 0.7, 0]}>
              <cylinderGeometry args={[2.3, 2.6, 1.4, 28]} />
              <Material preset="steel" />
            </mesh>
          </group>
        )),
      )}
      {WEIGHTS.map((_, k) => (
        <group key={k} position={[ledX(k), TOP - 3.5, LED_Z]}>
          <Led color="vermelho" brightness={bits[k] === '1' ? 1 : 0} leadLength={2} />
        </group>
      ))}
      <group position={[0, TOP - DIP_SWITCH_SEAT, DIP_Z]}>
        <DipSwitch positions={8} states={bits} color="azul" />
      </group>
      <group position={[-26, TOP - 3.3, -23]}>
        <IcDip pins={28} code="DECODIFICADOR" />
      </group>
      {[0, 1, 2].map((k) => (
        <group key={k} position={[11.5 + k * 13.2, TOP - 2.2, -23]}>
          <SevenSegment
            digit={value[k] === ' ' ? 'apagado' : value[k]!}
            color="vermelho"
            leadLength={2}
            unlit="#3a1d1b"
          />
        </group>
      ))}
    </group>
  );
}
