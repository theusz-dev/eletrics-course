/**
 * Emergency stop for a 22 mm panel cutout, in its own yellow enclosure:
 * red mushroom head (Ø 40 mm) with push-to-latch and turn-to-release, yellow
 * background disc and two NF contact blocks (11–12 and 21–22), one per safety
 * channel. Sizes from typical 22 mm series catalogues (IEC 60947-5-5).
 * Faces +Z, standing on y = 0; the cutaway removes the half with x > 0.
 */
import { LatheGeometry, Vector2 } from 'three';
import { Anchor, Explode } from '../core/view';
import { Material } from '../materials/Material';
import { FONT_SANS, fitText, useCanvasTexture } from '../materials/textures';
import { useDisposable } from '../shapes/Wire';
import type { PartMeta } from '../types';

export interface EmergencyStopProps {
  pressed?: boolean;
}

/** Enclosure (mm), head radius and travel of the button. */
const BOX = { w: 72, h: 72, d: 50 };
const HEAD_R = 20;
const TRAVEL = 6;

export const meta: PartMeta = {
  id: 'emergency-stop',
  label: 'Botão de emergência',
  category: 'eletromecanicos',
  summary:
    'Botão cogumelo vermelho sobre fundo amarelo, com retenção e dois blocos de contato NF, um para cada canal de segurança.',
  defaults: { pressed: false },
  controls: { pressed: { kind: 'toggle', label: 'Apertado (travado)' } },
  annotations: [
    { at: [HEAD_R * 0.6, BOX.h / 2 + 14, 26], text: 'Cogumelo: aperta e fica travado' },
    { at: [-24, BOX.h / 2 - 20, 6], text: 'Fundo amarelo: destaca o botão' },
    { at: [0, 0, 0], text: 'Dois contatos NF: 11–12 e 21–22', anchor: 'blocos', exploded: true },
  ],
  explode: true,
  cutaway: true,
  describe: (p) =>
    p.pressed
      ? 'Botão de emergência apertado e travado: os dois contatos normalmente fechados estão abertos. Gire o cogumelo para soltar.'
      : 'Botão de emergência solto: os dois contatos normalmente fechados, 11–12 e 21–22, estão fechados.',
  cut: { normal: [-1, 0, 0], through: [0, BOX.h / 2, 0] },
  view: [0.8, 0.45, 1.3],
};

/** Mushroom head: a domed profile turned around its axis (+Y before rotating). */
function headGeometry(): LatheGeometry {
  const profile: [number, number][] = [
    [0, 0],
    [HEAD_R - 3, 0],
    [HEAD_R, 3],
    [HEAD_R, 6],
    [HEAD_R - 2.5, 10],
    [HEAD_R - 9, 13],
    [0, 14],
  ];
  return new LatheGeometry(
    profile.map(([r, y]) => new Vector2(r, y)),
    48,
  );
}

export default function EmergencyStop(props: EmergencyStopProps) {
  const p = { ...meta.defaults, ...props } as Required<EmergencyStopProps>;
  const push = p.pressed ? -TRAVEL : 0;
  const cy = BOX.h / 2;
  const head = useDisposable(() => headGeometry(), []);
  const disc = useCanvasTexture(
    (ctx, w, h) => {
      ctx.fillStyle = '#f2c01a';
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, w / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1b1b1b';
      fitText(ctx, 'EMERGÊNCIA', w / 2, h * 0.1, w * 0.46, h * 0.09, {
        weight: 800,
        family: FONT_SANS,
      });
      fitText(ctx, 'GIRE P/ SOLTAR', w / 2, h * 0.9, w * 0.46, h * 0.065, {
        weight: 700,
        family: FONT_SANS,
      });
    },
    'e-stop-disc',
    { width: 512, height: 512, fonts: [`800 40px ${FONT_SANS}`] },
  );

  return (
    <group position={[0, cy, 0]}>
      {/* Yellow enclosure: a shell of five walls behind the lid. */}
      <group position={[0, 0, -BOX.d / 2]}>
        {(
          [
            [
              [BOX.w, BOX.h, 3],
              [0, 0, -BOX.d / 2 + 1.5],
            ],
            [
              [BOX.w, 3, BOX.d],
              [0, BOX.h / 2 - 1.5, 0],
            ],
            [
              [BOX.w, 3, BOX.d],
              [0, -BOX.h / 2 + 1.5, 0],
            ],
            [
              [3, BOX.h - 6, BOX.d],
              [BOX.w / 2 - 1.5, 0, 0],
            ],
            [
              [3, BOX.h - 6, BOX.d],
              [-BOX.w / 2 + 1.5, 0, 0],
            ],
          ] as [[number, number, number], [number, number, number]][]
        ).map(([size, at], k) => (
          <mesh key={k} position={at}>
            <boxGeometry args={size} />
            <Material preset="absYellow" clip />
          </mesh>
        ))}
      </group>

      {/* Lid with the printed disc. */}
      <Explode offset={[0, 0, 18]}>
        <mesh position={[0, 0, 1.5]}>
          <boxGeometry args={[BOX.w, BOX.h, 3]} />
          <Material preset="absYellow" clip />
        </mesh>
        <mesh position={[0, 0, 3.1]}>
          <circleGeometry args={[31, 64]} />
          <Material map={disc} roughness={0.5} transparent clip />
        </mesh>
        <mesh position={[0, 0, 5]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[14.5, 15, 4, 40]} />
          <Material preset="chrome" roughness={0.3} clip />
        </mesh>
      </Explode>

      {/* Mushroom head and its plunger. */}
      <Explode offset={[0, 0, 40]} delay={0.1}>
        <group position={[0, 0, push]}>
          <mesh geometry={head} position={[0, 0, 13]} rotation={[Math.PI / 2, 0, 0]}>
            <Material preset="absRed" clip />
          </mesh>
          <mesh position={[0, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[9, 9, 27, 32]} />
            <Material preset="absRed" clip />
          </mesh>
        </group>
      </Explode>

      {/* Two NF contact blocks, each with screw terminals and a moving bridge. */}
      <Anchor name="blocos" position={[0, -14, -30]} />
      {[-11, 11].map((x) => (
        <Explode key={x} offset={[x * 2.4, 0, -10]}>
          <group position={[x, 0, -28]}>
            {[-12.5, 12.5].map((y) => (
              <group key={y}>
                <mesh position={[0, y, 0]}>
                  <boxGeometry args={[18, 5, 24]} />
                  <Material preset="pbtBlack" clip />
                </mesh>
                <mesh position={[0, Math.sign(y) * 16, 4]}>
                  <cylinderGeometry args={[2.8, 2.8, 2, 20]} />
                  <Material preset="nickel" />
                </mesh>
                {/* Fixed contact strip. */}
                <mesh position={[0, y * 0.45, -6]}>
                  <boxGeometry args={[5, 6, 1.2]} />
                  <Material preset="brass" clip />
                </mesh>
              </group>
            ))}
            <mesh position={[0, 0, -11]}>
              <boxGeometry args={[18, 30, 2]} />
              <Material preset="pbtBlack" clip />
            </mesh>
            {/* Red marking of an NF block, and the bridge that leaves the contacts when pressed. */}
            <mesh position={[0, 0, 12.5]}>
              <boxGeometry args={[10, 8, 1]} />
              <Material preset="absRed" clip />
            </mesh>
            <mesh position={[0, 0, -4.8 + push * 0.6]}>
              <boxGeometry args={[4, 16, 1.2]} />
              <Material preset="copper" clip />
            </mesh>
          </group>
        </Explode>
      ))}
    </group>
  );
}
