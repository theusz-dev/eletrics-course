/**
 * A chip in its package, opened (lessons 35.1 and 35.9): a 7 × 7 mm
 * QFN-style package with the black epoxy cut away to show the copper lead
 * frame, the silicon die (3 × 3 mm, 0,3 mm thick) glued on the centre pad and
 * the bond wires, 25 µm gold wires drawn thicker so they show, from the pads
 * on the edge of the die to the leads. `open` removes the epoxy over the die.
 */
import { CatmullRomCurve3, TubeGeometry, Vector3 } from 'three';
import { Material } from '../materials/Material';
import { useCanvasTexture } from '../materials/textures';
import { useDisposable } from '../shapes/Wire';
import type { PartMeta, PartProps, Vec3 } from '../types';

export interface ChipPackageProps {
  open?: boolean;
}

const PKG = 7;
const PKG_H = 0.85;
const DIE = 3;
const DIE_H = 0.3;
const PAD_Y = 0.2;
const LEADS = 6; // per side
const PITCH = 0.65;

const read = (props: PartProps) => {
  const p = { ...meta.defaults, ...props };
  return { open: p.open !== false };
};

export const meta: PartMeta = {
  id: 'chip-package',
  label: 'Chip no encapsulamento, aberto',
  category: 'semicondutores',
  summary:
    'Um chip de silício dentro do encapsulamento, com o epóxi aberto: o pedaço de silício colado no centro e os fios de ouro finíssimos que ligam as bordas dele aos terminais.',
  defaults: { open: true },
  controls: { open: { kind: 'toggle', label: 'Epóxi aberto' } },
  annotations: [
    { at: [0, PAD_Y + DIE_H, 0], text: 'O chip de silício: 3 × 3 mm' },
    {
      at: [DIE / 2 + 0.9, PAD_Y + DIE_H + 0.35, 0],
      text: 'Fio de ouro de 25 µm (mais fino que um cabelo)',
    },
    { at: [PKG / 2 - 0.3, PAD_Y, PITCH / 2], text: 'Terminal do encapsulamento' },
    { at: [-PKG / 2 + 0.4, PKG_H, -PKG / 2 + 0.4], text: 'Epóxi preto que protege tudo' },
  ],
  describe: (props) =>
    read(props).open
      ? 'Encapsulamento de 7 × 7 mm com o epóxi aberto: no centro, um chip de silício de 3 × 3 mm, e 24 fios de ouro, das ilhas na borda do chip até os terminais.'
      : 'Encapsulamento plástico de 7 × 7 mm, fechado: só aparecem o epóxi preto e os terminais nas bordas.',
  view: [0.45, 1, 0.8],
  stage: { margin: 1.15 },
};

/** Leads around the package: [x, z, side normal x, z]. */
function leads(): [number, number, number, number][] {
  const out: [number, number, number, number][] = [];
  for (let i = 0; i < LEADS; i++) {
    const c = (i - (LEADS - 1) / 2) * PITCH;
    out.push([PKG / 2 - 0.35, c, 1, 0], [-PKG / 2 + 0.35, c, -1, 0]);
    out.push([c, PKG / 2 - 0.35, 0, 1], [c, -PKG / 2 + 0.35, 0, -1]);
  }
  return out;
}

function Bond({ from, to }: { from: Vec3; to: Vec3 }) {
  const geometry = useDisposable(() => {
    const a = new Vector3(...from);
    const b = new Vector3(...to);
    const up = new Vector3().lerpVectors(a, b, 0.25).setY(from[1] + 0.45);
    const mid = new Vector3().lerpVectors(a, b, 0.6).setY(from[1] + 0.3);
    return new TubeGeometry(new CatmullRomCurve3([a, up, mid, b]), 24, 0.025, 6, false);
  }, [from, to]);
  return (
    <mesh geometry={geometry}>
      <Material preset="gold" />
    </mesh>
  );
}

export default function ChipPackage(props: ChipPackageProps) {
  const { open } = read(props as PartProps);
  const die = useCanvasTexture(
    (ctx, w, h) => {
      ctx.fillStyle = '#3c4552';
      ctx.fillRect(0, 0, w, h);
      const blocks = [
        ['#4f6b8f', 0.12, 0.12, 0.36, 0.34],
        ['#6b5a87', 0.52, 0.12, 0.36, 0.34],
        ['#3f7a72', 0.12, 0.52, 0.22, 0.36],
        ['#7a6a46', 0.38, 0.52, 0.5, 0.16],
        ['#556b8a', 0.38, 0.72, 0.5, 0.16],
      ] as const;
      for (const [c, x, y, bw, bh] of blocks) {
        ctx.fillStyle = c;
        ctx.fillRect(x * w, y * h, bw * w, bh * h);
        ctx.strokeStyle = 'rgba(255,255,255,0.15)';
        for (let k = 0; k < 12; k++) {
          ctx.beginPath();
          ctx.moveTo(x * w, (y + (bh * k) / 12) * h);
          ctx.lineTo((x + bw) * w, (y + (bh * k) / 12) * h);
          ctx.stroke();
        }
      }
      ctx.fillStyle = '#c9ccd1';
      for (let i = 0; i < LEADS; i++) {
        const c = 0.5 + ((i - (LEADS - 1) / 2) * PITCH * 0.45) / DIE;
        const s = 0.05;
        ctx.fillRect(c * w - (s * w) / 2, 0.02 * h, s * w, s * h);
        ctx.fillRect(c * w - (s * w) / 2, 0.93 * h, s * w, s * h);
        ctx.fillRect(0.02 * w, c * h - (s * h) / 2, s * w, s * h);
        ctx.fillRect(0.93 * w, c * h - (s * h) / 2, s * w, s * h);
      }
    },
    'die',
    { width: 512, height: 512 },
  );
  const dieTop = PAD_Y + DIE_H;
  return (
    <group>
      {/* Lead frame: centre pad and leads. */}
      <mesh position={[0, PAD_Y / 2, 0]}>
        <boxGeometry args={[DIE + 0.6, PAD_Y, DIE + 0.6]} />
        <Material preset="copper" />
      </mesh>
      {leads().map(([x, z, nx, nz], i) => (
        <mesh key={i} position={[x, PAD_Y / 2, z]}>
          <boxGeometry args={[nx ? 0.7 : 0.3, PAD_Y, nz ? 0.7 : 0.3]} />
          <Material preset="tin" />
        </mesh>
      ))}
      {/* The die. */}
      <mesh position={[0, PAD_Y + DIE_H / 2, 0]}>
        <boxGeometry args={[DIE, DIE_H, DIE]} />
        <Material color="#5a606a" metalness={0.6} roughness={0.25} />
      </mesh>
      <mesh position={[0, dieTop + 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[DIE, DIE]} />
        <Material color="#ffffff" map={die} metalness={0.5} roughness={0.2} />
      </mesh>
      {/* Bond wires. */}
      {leads().map(([x, z, nx, nz], i) => {
        const inset = DIE / 2 - 0.13;
        const scale = 0.45;
        const from: Vec3 = nx ? [nx * inset, dieTop, z * scale] : [x * scale, dieTop, nz * inset];
        const to: Vec3 = [x - nx * 0.15, PAD_Y, z - nz * 0.15];
        return <Bond key={i} from={from} to={to} />;
      })}
      {/* Epoxy: a ring around the opening, or the whole body when closed. */}
      {open ? (
        [
          [0, PKG / 2 - 1, PKG, 2],
          [0, -PKG / 2 + 1, PKG, 2],
          [PKG / 2 - 1, 0, 2, PKG - 4],
          [-PKG / 2 + 1, 0, 2, PKG - 4],
        ].map(([x, z, w, d], i) => (
          <mesh key={i} position={[x!, PAD_Y + (PKG_H - PAD_Y) / 2, z!]}>
            <boxGeometry args={[w!, PKG_H - PAD_Y, d!]} />
            <Material preset="epoxyBlack" />
          </mesh>
        ))
      ) : (
        <mesh position={[0, PAD_Y + (PKG_H - PAD_Y) / 2, 0]}>
          <boxGeometry args={[PKG, PKG_H - PAD_Y, PKG]} />
          <Material preset="epoxyBlack" />
        </mesh>
      )}
      <mesh position={[0, -0.01, 0]}>
        <boxGeometry args={[PKG, 0.02, PKG]} />
        <Material preset="epoxyBlack" />
      </mesh>
    </group>
  );
}
