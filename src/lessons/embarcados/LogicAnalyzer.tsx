/*
 * A logic analyzer screen shared by the embedded systems track: one lane per
 * digital channel in the color of its probe wire, decoder annotations above
 * the lanes, a time grid and the two things everyone does in the real
 * software: zoom, and measure the time between two points (click one, move
 * to the other). Scrolls sideways when the capture is wider than the card.
 */
import { useId, useMemo, useState, type PointerEvent } from 'react';
import type { Annotation, Trace } from './logica';
import { formatSI } from '../m00/formato';

export interface LogicAnalyzerProps {
  traces: readonly Trace[];
  annotations?: readonly Annotation[];
  /** Seconds per sample, for the time ruler. */
  dt: number;
  label: string;
  /** Pixels per sample before zooming. */
  scale?: number;
}

const ROW = 50;
const LEFT = 56;
const WAVE = 18;
const RULER = 24;
const ZOOMS = [0.5, 1, 2, 4] as const;
/** Approximate width of a 9 px monospace character. */
const CHAR = 5.5;

/** A "nice" grid step (1, 2 or 5 × 10ⁿ seconds) at least `minPx` wide. */
function gridStep(dt: number, px: number, minPx: number): number {
  const raw = (minPx / px) * dt;
  const base = 10 ** Math.floor(Math.log10(raw));
  return [1, 2, 5, 10].map((k) => k * base).find((s) => s >= raw * 0.999)!;
}

function wavePath(t: Trace, x: (i: number) => number, hi: number, lo: number): string {
  let d = '';
  let last = -1;
  t.samples.forEach((v, i) => {
    if (v === last) return;
    const y = v ? hi : lo;
    d += i === 0 ? `M${x(0)} ${y}` : `H${x(i)}V${y}`;
    last = v;
  });
  return `${d}H${x(t.samples.length)}`;
}

export default function LogicAnalyzer({
  traces,
  annotations = [],
  dt,
  label,
  scale = 3,
}: LogicAnalyzerProps) {
  const clip = useId();
  const [zoom, setZoom] = useState<number>(1);
  const [cursor, setCursor] = useState<number | null>(null);
  const [mark, setMark] = useState<number | null>(null);
  const n = Math.max(1, ...traces.map((t) => t.samples.length));
  // Short captures stretch to fill the card.
  const px = scale * zoom * Math.max(1, 600 / (n * scale));
  const width = LEFT + n * px + 10;
  const height = RULER + traces.length * ROW + 6;
  const x = (i: number) => LEFT + i * px;
  const step = gridStep(dt, px, 90);
  const ticks = Math.floor((n * dt) / step) + 1;

  const waves = useMemo(
    () =>
      traces.map((t, r) => {
        const hi = RULER + r * ROW + 22;
        return wavePath(t, (i) => LEFT + i * px, hi, hi + WAVE);
      }),
    [traces, px],
  );

  const sampleAt = (e: PointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const i = Math.round(((e.clientX - box.left) * (width / box.width) - LEFT) / px);
    return Math.min(n, Math.max(0, i));
  };
  const delta = cursor !== null && mark !== null ? Math.abs(cursor - mark) * dt : null;

  return (
    <div className="emb__la">
      <div className="emb__la-bar">
        <span className="emb__la-readout" aria-hidden="true">
          {delta !== null && delta > 0
            ? `Δt ${formatSI(delta, 's', 2)} · ${formatSI(1 / delta, 'Hz', 1)}`
            : mark !== null
              ? 'Marca em ' + formatSI(mark * dt, 's', 2) + '. Aponte outro ponto.'
              : 'Clique na tela para medir o tempo entre dois pontos.'}
        </span>
        <span className="emb__la-zoom" role="group" aria-label="Zoom da captura">
          <button
            type="button"
            aria-label="Afastar"
            disabled={zoom === ZOOMS[0]}
            onClick={() => setZoom((z) => ZOOMS[Math.max(0, ZOOMS.indexOf(z as 1) - 1)]!)}
          >
            −
          </button>
          <span aria-live="polite">{zoom * 100} %</span>
          <button
            type="button"
            aria-label="Aproximar"
            disabled={zoom === ZOOMS[ZOOMS.length - 1]}
            onClick={() =>
              setZoom((z) => ZOOMS[Math.min(ZOOMS.length - 1, ZOOMS.indexOf(z as 1) + 1)]!)
            }
          >
            +
          </button>
        </span>
      </div>
      <div
        className="emb__scroll"
        tabIndex={0}
        role="region"
        aria-label={`${label} (role para o lado se precisar)`}
      >
        <svg
          className="emb__la-svg"
          viewBox={`0 0 ${width} ${height}`}
          width={width}
          role="img"
          aria-label={`${label}. ${annotations.map((a) => a.label).join(', ')}`}
          onPointerMove={(e) => setCursor(sampleAt(e))}
          onPointerLeave={() => setCursor(null)}
          onPointerDown={(e) => {
            const i = sampleAt(e);
            setMark((m) => (m === null ? i : null));
          }}
        >
          <clipPath id={clip}>
            <rect x={LEFT} y={0} width={width - LEFT} height={height} />
          </clipPath>
          {Array.from({ length: ticks }, (_, k) => {
            const gx = LEFT + ((k * step) / dt) * px;
            return (
              <g key={k}>
                <line className="emb__la-grid" x1={gx} x2={gx} y1={RULER - 6} y2={height} />
                {gx < width - 30 && (
                  <text className="emb__la-time" x={gx + 4} y={12}>
                    {formatSI(k * step, 's', 2)}
                  </text>
                )}
              </g>
            );
          })}
          {traces.map((t, r) => {
            const top = RULER + r * ROW;
            return (
              <g key={t.name} className={`emb__la-ch${r % 6}`}>
                <line className="emb__la-base" x1={0} x2={width} y1={top} y2={top} />
                <rect className="emb__la-tag" x={6} y={top + 20} width={4} height={22} rx={2} />
                <text className="emb__la-name" x={15} y={top + 35}>
                  {t.name}
                </text>
                <path className="emb__la-fill" d={`${waves[r]}V${top + 40}H${LEFT}Z`} />
                <path className="emb__la-wave" d={waves[r]} />
              </g>
            );
          })}
          <g clipPath={`url(#${clip})`}>
            {annotations.map((a, i) => {
              const y0 = RULER + a.channel * ROW + 3;
              const w = Math.max(3, x(a.end) - x(a.start) - 2);
              const fits = Math.floor((w - 4) / CHAR);
              const text =
                a.label.length <= fits
                  ? a.label
                  : fits >= 3
                    ? `${a.label.slice(0, fits - 1)}…`
                    : '';
              return (
                <g key={i} className={`emb__la-note emb__la-note--${a.kind}`}>
                  <title>{a.label}</title>
                  <rect x={x(a.start) + 1} y={y0} width={w} height={15} rx={4} />
                  <text x={x(a.start) + 1 + w / 2} y={y0 + 11} textAnchor="middle">
                    {text || (fits >= 1 ? a.label.slice(0, 1) : '')}
                  </text>
                </g>
              );
            })}
          </g>
          {mark !== null && cursor !== null && (
            <rect
              className="emb__la-span"
              x={x(Math.min(mark, cursor))}
              y={RULER - 6}
              width={Math.abs(mark - cursor) * px}
              height={height}
            />
          )}
          {[mark, cursor].map(
            (c, k) =>
              c !== null && (
                <line
                  key={k}
                  className={k ? 'emb__la-cursor' : 'emb__la-mark'}
                  x1={x(c)}
                  x2={x(c)}
                  y1={RULER - 6}
                  y2={height}
                />
              ),
          )}
        </svg>
      </div>
    </div>
  );
}
