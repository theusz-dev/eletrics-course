/**
 * Cylindrical lithium-ion cell, 18650 (Ø 18 × 65 mm) or 21700 (Ø 21 × 70 mm),
 * the cell inside bicycle, scooter and many car packs. Nickel-plated steel can
 * (the negative terminal), positive top cap with its vent, the PTC ring and
 * the current interrupt device (CID), plastic sleeve and insulating ring.
 * Cutaway: the wound "jelly roll" of cathode on aluminium foil, separator and
 * graphite anode on copper foil, around a hollow centre. A damaged cell shows
 * a torn sleeve at the top, where the can (−) sits next to the cap (+).
 */
import { DoubleSide, LatheGeometry, Vector2 } from 'three';
import { formatNumber } from '../core/format';
import { Anchor, Explode } from '../core/view';
import { Material } from '../materials/Material';
import { FONT_SANS, fitText, useCanvasTexture } from '../materials/textures';
import { useDisposable } from '../shapes/Wire';
import type { PartMeta, PartProps } from '../types';
import { CutDecal, lathe, shellProfile } from './_power-shared';

type Format = '18650' | '21700';
type Chemistry = 'nmc' | 'lfp';

export interface LiIonCellProps {
  format?: Format;
  chemistry?: Chemistry;
  /** Torn sleeve near the positive end. */
  damaged?: boolean;
}

/** Diameter and length (mm) and a typical capacity (mAh) per chemistry. */
const FORMATS: Record<Format, { d: number; l: number; mah: Record<Chemistry, number> }> = {
  '18650': { d: 18.3, l: 65, mah: { nmc: 3000, lfp: 1500 } },
  '21700': { d: 21.2, l: 70, mah: { nmc: 5000, lfp: 2500 } },
};

const CHEM: Record<
  Chemistry,
  { volts: string; name: string; sleeve: string; dark: string; text: string }
> = {
  nmc: { volts: '3,6V', name: 'Li-ion NMC', sleeve: '#2f5fa8', dark: '#1b3a6d', text: '#ffffff' },
  lfp: { volts: '3,2V', name: 'LiFePO4', sleeve: '#3d8a4e', dark: '#22552f', text: '#ffffff' },
};

function formatOf(p: PartProps): Format {
  return p.format === '18650' ? '18650' : '21700';
}

function chemOf(p: PartProps): Chemistry {
  return p.chemistry === 'lfp' ? 'lfp' : 'nmc';
}

export const meta: PartMeta = {
  id: 'li-ion-cell',
  label: 'Célula cilíndrica de lítio (18650 ou 21700)',
  category: 'energia',
  summary:
    'A célula de bicicletas, patinetes e muitos carros elétricos: lata de aço, tampa com válvula e proteções, e por dentro o rolo de cátodo, separador e ânodo.',
  defaults: { format: '21700', chemistry: 'nmc', damaged: false },
  controls: {
    format: {
      kind: 'select',
      label: 'Formato',
      options: [
        { value: '18650', label: '18650 (18 × 65 mm)' },
        { value: '21700', label: '21700 (21 × 70 mm)' },
      ],
    },
    chemistry: {
      kind: 'select',
      label: 'Química',
      options: [
        { value: 'nmc', label: 'NMC, 3,6 V' },
        { value: 'lfp', label: 'LiFePO4, 3,2 V' },
      ],
    },
    damaged: { kind: 'toggle', label: 'Plástico rasgado' },
  },
  annotations: (p) => {
    const f = FORMATS[formatOf(p)];
    const r = f.d / 2;
    const list = [
      {
        at: [f.l / 2 + 0.5, r, 0] as [number, number, number],
        text: 'Polo positivo (+): a tampa com furos da válvula',
        exploded: false,
      },
      {
        at: [-f.l / 2 - 0.2, r * 0.5, 0] as [number, number, number],
        text: 'Polo negativo (−): o fundo e toda a lata de aço',
        exploded: false,
      },
      {
        at: [0, 0, 0] as [number, number, number],
        anchor: 'cap',
        text: 'Tampa: válvula de alívio, PTC e CID, que abre o circuito se a pressão sobe',
      },
      {
        at: [0, 0, 0] as [number, number, number],
        anchor: 'roll',
        text: 'Rolo: cátodo no alumínio, separador, ânodo de grafite no cobre',
      },
      {
        at: [0, 0, 0] as [number, number, number],
        anchor: 'sleeve',
        text: 'Capa plástica: é ela que isola a lata, que é o negativo',
        exploded: true,
      },
    ];
    if (p.damaged)
      list.push({
        at: [0, 0, 0] as [number, number, number],
        anchor: 'tear',
        text: 'Plástico rasgado: a lata (−) fica exposta ao lado da tampa (+)',
      });
    return list;
  },
  explode: true,
  cutaway: true,
  describe: (p) => {
    const fmt = formatOf(p);
    const f = FORMATS[fmt];
    const c = CHEM[chemOf(p)];
    const mah = f.mah[chemOf(p)];
    const wh = (mah / 1000) * (chemOf(p) === 'lfp' ? 3.2 : 3.6);
    const damage = p.damaged
      ? ' O plástico está rasgado perto do polo positivo: um fio ou uma tira de níquel encostando ali faz curto. Célula assim é trocada.'
      : '';
    return `Célula ${fmt} ${c.name}, ${c.volts.replace('V', ' V')} nominais, Ø ${formatNumber(f.d)} × ${formatNumber(f.l)} mm, com cerca de ${formatNumber(mah, 4)} mAh e ${formatNumber(wh, 3)} Wh (valores típicos).${damage}`;
  },
  view: [0.45, 0.6, 1.5],
};

export default function LiIonCell(props: LiIonCellProps) {
  const p = { ...meta.defaults, ...props } as Required<LiIonCellProps>;
  const fmt = formatOf(p as unknown as PartProps);
  const chem = chemOf(p as unknown as PartProps);
  const f = FORMATS[fmt];
  const c = CHEM[chem];
  const R = f.d / 2;
  const L = f.l;
  const crimp = L - 3.2; // the groove that holds the top cap
  const roll = { bottom: 1.2, top: crimp - 2.2, r: R - 0.35 };

  const can = useDisposable(() => {
    const outer: [number, number][] = [
      [0, 0],
      [R - 0.8, 0],
      [R - 0.15, 0.35],
      [R, 1.0],
      [R, crimp - 1.4],
      [R - 0.9, crimp - 0.6],
      [R - 0.9, crimp + 0.3],
      [R, crimp + 1.2],
      [R, L - 0.9],
      [R - 0.4, L - 0.35],
      [R - 1.3, L - 0.35],
    ];
    return lathe(shellProfile(outer, 0.22), 64, { angle: 40 });
  }, [R, L, crimp]);

  const sleeve = useDisposable(() => {
    const pts: [number, number][] = [
      [R - 1.6, -0.08],
      [R - 0.6, -0.08],
      [R + 0.1, 0.4],
      [R + 0.1, crimp - 1.4],
      [R - 0.8, crimp - 0.6],
      [R - 0.8, crimp + 0.3],
      [R + 0.1, crimp + 1.2],
      [R + 0.1, L - 0.85],
      [R - 0.3, L - 0.2],
      [R - 1.8, L - 0.2],
    ];
    const shell = shellProfile(pts, 0.09);
    const v = shell.map(([r, y]) => new Vector2(Math.max(r, 0), y));
    // A damaged sleeve misses a wedge near the top: drawn as an open lathe.
    // Built half a turn around and turned back, so the middle of the print (U = 0,5)
    // faces the viewer and the seam hides behind the cell, as in `lathe` with `seam`.
    const g = p.damaged
      ? new LatheGeometry(v, 64, 0.5 + Math.PI, Math.PI * 2 - 0.9)
      : new LatheGeometry(v, 64);
    g.rotateY(Math.PI);
    // V along the height, so the print lands where it is drawn (as `lathe` does).
    const position = g.attributes.position!;
    const uv = g.attributes.uv!;
    for (let i = 0; i < position.count; i++) uv.setY(i, position.getY(i) / L);
    if (p.damaged) {
      // U around the whole cell, not just the open arc.
      const span = (Math.PI * 2 - 0.9) / (Math.PI * 2);
      for (let i = 0; i < uv.count; i++)
        uv.setX(i, uv.getX(i) * span + (0.5 + Math.PI) / (Math.PI * 2));
    }
    uv.needsUpdate = true;
    return g;
  }, [R, L, crimp, p.damaged]);

  const sleeveTop = useDisposable(() => {
    // Above the tear the sleeve is still whole: a short ring that closes the wedge.
    const pts: [number, number][] = [
      [R + 0.1, L - 9],
      [R + 0.1, L - 0.85],
      [R - 0.3, L - 0.2],
      [R - 1.8, L - 0.2],
      [R - 1.8, L - 0.29],
      [R - 0.38, L - 0.29],
      [R + 0.01, L - 0.88],
      [R + 0.01, L - 9],
    ];
    return new LatheGeometry(
      pts.map(([r, y]) => new Vector2(r, y)),
      12,
      0.5 - 0.9,
      0.55,
    );
  }, [R, L]);

  const insulator = useDisposable(
    () =>
      lathe(
        [
          [R * 0.42, L - 0.3],
          [R - 1.4, L - 0.3],
          [R - 1.4, L - 0.05],
          [R * 0.42, L - 0.05],
        ],
        56,
      ),
    [R, L],
  );

  const cap = useDisposable(
    () =>
      lathe(
        [
          [0, L + 0.1],
          [R * 0.36, L + 0.1],
          [R * 0.4, L - 0.5],
          [R - 1.3, L - 0.7],
          [R - 1.3, L - 1.0],
          [0, L - 1.0],
        ],
        56,
        { angle: 40 },
      ),
    [R, L],
  );

  const ptc = useDisposable(
    () =>
      lathe(
        [
          [R * 0.45, L - 1.0],
          [R - 1.3, L - 1.0],
          [R - 1.3, L - 1.45],
          [R * 0.45, L - 1.45],
        ],
        56,
      ),
    [R, L],
  );

  const cid = useDisposable(
    () =>
      lathe(
        [
          [0, L - 2.1],
          [R * 0.25, L - 2.1],
          [R * 0.5, L - 1.55],
          [R - 1.3, L - 1.5],
          [R - 1.3, L - 1.75],
          [R * 0.5, L - 1.8],
          [R * 0.25, L - 2.35],
          [0, L - 2.35],
        ],
        56,
        { angle: 40 },
      ),
    [R, L],
  );

  const gasket = useDisposable(
    () =>
      lathe(
        [
          [R - 1.6, crimp + 0.2],
          [R - 0.95, crimp + 0.2],
          [R - 0.95, L - 0.6],
          [R - 1.4, L - 0.6],
          [R - 1.4, crimp + 0.6],
          [R - 1.6, crimp + 0.6],
        ],
        56,
      ),
    [R, L, crimp],
  );

  const rollGeo = useDisposable(
    () =>
      lathe(
        [
          [1.6, roll.bottom],
          [roll.r, roll.bottom],
          [roll.r, roll.top],
          [1.6, roll.top],
        ],
        56,
      ),
    [roll.bottom, roll.top, roll.r],
  );

  const label = useLabelMap(fmt, chem, c, FORMATS[fmt].mah[chem]);
  const section = useRollSection(R);
  const rollSide = useRollSide();

  return (
    // Lathe space: axis along +Y from the negative end; turned to lie along X.
    <group position={[-L / 2, R, 0]} rotation={[0, 0, -Math.PI / 2]}>
      {/* Can: the negative terminal. */}
      <mesh geometry={can}>
        <Material preset="nickel" color="#cfd0cc" roughness={0.25} clip cutColor="#8f9194" />
      </mesh>

      {/* Jelly roll, pulled out a little in the exploded view. */}
      <Explode offset={[0, -L * 0.18, 0]} delay={0.3}>
        <mesh geometry={rollGeo}>
          <Material color="#ffffff" map={rollSide} roughness={0.7} clip cutColor="#1d1d1f" />
        </mesh>
        <CutDecal
          width={roll.r * 2}
          height={roll.top - roll.bottom}
          position={[0, (roll.top + roll.bottom) / 2, 0.02]}
          map={section}
          roughness={0.6}
          metalness={0.15}
        />
        <Anchor name="roll" position={[R * 0.45, L * 0.45, 0.2]} />
      </Explode>

      {/* Top cap stack: cap (+), PTC ring, CID disc and the sealing gasket. */}
      <Explode offset={[0, L * 0.3, 0]}>
        <mesh geometry={cap}>
          <Material preset="nickel" color="#dcdcd8" roughness={0.2} clip cutColor="#9a9a9c" />
        </mesh>
        {[0, 1, 2, 3].map((k) => {
          const a = (k * Math.PI) / 2 + Math.PI / 4;
          return (
            <mesh
              key={k}
              position={[Math.cos(a) * R * 0.62, L - 0.62, Math.sin(a) * R * 0.62]}
              rotation={[0, -a, 0]}
            >
              <boxGeometry args={[1.6, 0.25, 1.1]} />
              <Material color="#111214" roughness={0.8} />
            </mesh>
          );
        })}
        <Explode offset={[0, -L * 0.05, 0]}>
          <mesh geometry={ptc}>
            <Material color="#2a2a2c" roughness={0.6} clip cutColor="#3a3a3c" />
          </mesh>
        </Explode>
        <Explode offset={[0, -L * 0.1, 0]}>
          <mesh geometry={cid}>
            <Material preset="aluminum" roughness={0.3} clip cutColor="#a9acb0" />
          </mesh>
        </Explode>
        <mesh geometry={gasket}>
          <Material color="#1b1b1d" roughness={0.5} clip cutColor="#2a2a2e" />
        </mesh>
        <mesh geometry={insulator}>
          <Material preset="paper" color="#efe6c8" roughness={0.85} clip cutColor="#d8cfae" />
        </mesh>
        <Anchor name="cap" position={[R * 0.4, L + 0.2, 0]} />
      </Explode>

      {/* Printed sleeve: the insulation of the can. */}
      <Explode offset={[-R * 2.4, 0, 0]}>
        <mesh geometry={sleeve}>
          <Material
            preset="pvc"
            color="#ffffff"
            map={label}
            roughness={0.3}
            clearcoat={0.7}
            clearcoatRoughness={0.2}
            side={DoubleSide}
            clip
            cutColor={c.dark}
          />
        </mesh>
        {p.damaged && (
          <mesh position={[0, (L - 16 + 0.4) / 2, 0]}>
            <cylinderGeometry args={[R + 0.1, R + 0.1, L - 16 - 0.4, 12, 1, true, -0.4, 0.9]} />
            <Material preset="pvc" color={c.sleeve} roughness={0.3} side={DoubleSide} />
          </mesh>
        )}
        {p.damaged && (
          <mesh geometry={sleeveTop}>
            <Material preset="pvc" color={c.sleeve} roughness={0.3} side={DoubleSide} clip />
          </mesh>
        )}
        <Anchor name="sleeve" position={[-R, L * 0.3, 0]} />
      </Explode>
      {p.damaged && (
        <Anchor name="tear" position={[Math.sin(0.05) * R, L - 14, Math.cos(0.05) * R]} />
      )}
    </group>
  );
}

/** Sleeve print: generic, no brand. U runs around the cell, V along it (+ at V = 1). */
function useLabelMap(fmt: Format, chem: Chemistry, c: (typeof CHEM)[Chemistry], mah: number) {
  return useCanvasTexture(
    (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, w, 0);
      g.addColorStop(0, c.dark);
      g.addColorStop(0.35, c.sleeve);
      g.addColorStop(0.6, c.sleeve);
      g.addColorStop(1, c.dark);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fillRect(0, h * 0.06, w, h * 0.012);
      const along = (u: number, v: number, draw: () => void) => {
        ctx.save();
        ctx.translate(u * w, (1 - v) * h);
        ctx.rotate(-Math.PI / 2);
        draw();
        ctx.restore();
      };
      ctx.fillStyle = c.text;
      ctx.textBaseline = 'middle';
      along(0.4, 0.45, () => {
        ctx.textAlign = 'center';
        ctx.font = `800 ${w * 0.075}px ${FONT_SANS}`;
        ctx.fillText(fmt, 0, 0);
      });
      along(0.5, 0.45, () => {
        fitText(
          ctx,
          `${c.name}  ${c.volts}  ${formatNumber(mah, 4)}mAh`,
          0,
          0,
          h * 0.62,
          w * 0.04,
          {
            weight: 600,
          },
        );
      });
      along(0.6, 0.45, () => {
        fitText(
          ctx,
          'Não perfure, não aqueça, não ponha em curto. Descarte em ponto de coleta.',
          0,
          0,
          h * 0.7,
          w * 0.024,
          { weight: 500 },
        );
      });
      ctx.font = `800 ${w * 0.08}px ${FONT_SANS}`;
      ctx.textAlign = 'center';
      along(0.47, 0.93, () => ctx.fillText('+', 0, 0));
      along(0.47, 0.03, () => ctx.fillText('−', 0, 0));
    },
    `liion|${fmt}|${chem}`,
    { width: 1024, height: 1024, fonts: [`800 40px ${FONT_SANS}`, `600 40px ${FONT_SANS}`] },
  );
}

/** The cut face of the jelly roll: thin layers repeated from the centre out. */
function useRollSection(R: number) {
  return useCanvasTexture(
    (ctx, w, h) => {
      ctx.fillStyle = '#141416';
      ctx.fillRect(0, 0, w, h);
      const centre = w / 2;
      const hole = w * 0.08;
      // One winding is about 0,45 mm: Al foil, cathode, separator, anode, Cu foil, anode, separator, cathode.
      const unit = (w / (R * 2)) * 0.45;
      const layers: [string, number][] = [
        ['#c8cbcf', 0.06],
        ['#26272b', 0.22],
        ['#eeeae0', 0.08],
        ['#555a60', 0.2],
        ['#c27a45', 0.06],
        ['#555a60', 0.2],
        ['#eeeae0', 0.08],
        ['#26272b', 0.1],
      ];
      for (const sign of [-1, 1]) {
        let x = hole;
        while (x < centre) {
          for (const [color, frac] of layers) {
            const t = frac * unit;
            ctx.fillStyle = color;
            const px = sign > 0 ? centre + x : centre - x - t;
            ctx.fillRect(px, h * 0.03, t + 0.4, h * 0.94);
            x += t;
          }
        }
      }
      ctx.fillStyle = '#0a0a0b';
      ctx.fillRect(centre - hole, 0, hole * 2, h);
      // Tabs: aluminium to the top (+), copper to the bottom (−).
      ctx.fillStyle = '#c8cbcf';
      ctx.fillRect(centre + hole * 1.4, 0, w * 0.05, h * 0.05);
      ctx.fillStyle = '#c27a45';
      ctx.fillRect(centre - hole * 2.2, h * 0.95, w * 0.05, h * 0.05);
    },
    `liion-section|${R.toFixed(1)}`,
    { width: 1024, height: 512 },
  );
}

/** Outside of the roll (seen when it slides out): the outer separator wrap. */
function useRollSide() {
  return useCanvasTexture(
    (ctx, w, h) => {
      ctx.fillStyle = '#e6e2d6';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(0,0,0,0.06)';
      for (let y = 0; y < h; y += 6) ctx.fillRect(0, y, w, 2);
      ctx.fillStyle = '#c9a44a';
      ctx.fillRect(w * 0.48, 0, w * 0.04, h);
    },
    'liion-roll-side',
    { width: 128, height: 256 },
  );
}
