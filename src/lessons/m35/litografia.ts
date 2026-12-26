/**
 * Lesson 35.4: how small a scanner can print. The Rayleigh criterion for the
 * half-pitch, R = k₁·λ/NA, and the aerial image of a dense line/space mask
 * under tilted (off-axis) coherent illumination: the diffraction orders that
 * fit inside the lens interfere on the wafer. With the tilt set to λ/(2p),
 * the zeroth and first orders fit down to a pitch of λ/(2·NA), the k₁ = 0,25
 * limit of a single exposure.
 */

export interface LightSource {
  id: string;
  label: string;
  /** Wavelength (nm). */
  lambda: number;
  /** Numerical aperture of the projection lens (typical maximum). */
  na: number;
  /** Rough year it entered volume production. */
  year: number;
}

export const SOURCES: LightSource[] = [
  { id: 'g', label: 'Lâmpada de mercúrio, linha g (436 nm)', lambda: 436, na: 0.45, year: 1985 },
  { id: 'i', label: 'Lâmpada de mercúrio, linha i (365 nm)', lambda: 365, na: 0.6, year: 1990 },
  { id: 'krf', label: 'Laser KrF (248 nm)', lambda: 248, na: 0.8, year: 1996 },
  { id: 'arf', label: 'Laser ArF a seco (193 nm)', lambda: 193, na: 0.93, year: 2002 },
  {
    id: 'arfi',
    label: 'Laser ArF com imersão em água (193 nm)',
    lambda: 193,
    na: 1.35,
    year: 2007,
  },
  { id: 'euv', label: 'EUV (13,5 nm)', lambda: 13.5, na: 0.33, year: 2019 },
  { id: 'euv-hna', label: 'EUV de alta abertura (13,5 nm)', lambda: 13.5, na: 0.55, year: 2025 },
];

export const findSource = (id: string) => SOURCES.find((s) => s.id === id) ?? SOURCES[0]!;

/** Smallest printable half-pitch (nm) for a given k₁. */
export const resolution = (s: LightSource, k1: number) => (k1 * s.lambda) / s.na;

/** k₁ needed to print a half-pitch `hp` (nm). */
export const k1For = (s: LightSource, hp: number) => (hp * s.na) / s.lambda;

/** Single-exposure limit. */
export const K1_LIMIT = 0.25;
/** Comfortable value for volume production. */
export const K1_PRODUCTION = 0.3;

/** Masks needed when one exposure cannot print the pattern (rough estimate). */
export const exposuresNeeded = (k1: number) => Math.max(1, Math.ceil(K1_PRODUCTION / k1 - 1e-9));

/** Fourier coefficient of order n of a 50 % line/space mask (clear = 1). */
const order = (n: number) => (n === 0 ? 0.5 : Math.sin((Math.PI * n) / 2) / (Math.PI * n));

/**
 * Aerial image of a line/space grating of half-pitch `hp` (nm), `samples`
 * points over one pitch. Intensity normalised to an open frame = 1.
 */
export function aerialImage(s: LightSource, hp: number, samples = 120): number[] {
  const pitch = 2 * hp;
  // Illumination tilt (as a direction sine), capped by the lens.
  const tilt = Math.min(s.lambda / (2 * pitch), s.na);
  const orders: number[] = [];
  for (let n = -40; n <= 40; n++) {
    if (Math.abs((n * s.lambda) / pitch - tilt) <= s.na + 1e-12) orders.push(n);
  }
  const out: number[] = [];
  for (let k = 0; k < samples; k++) {
    const u = k / samples;
    let re = 0;
    let im = 0;
    for (const n of orders) {
      const c = order(n);
      re += c * Math.cos(2 * Math.PI * n * u);
      im += c * Math.sin(2 * Math.PI * n * u);
    }
    out.push(re * re + im * im);
  }
  return out;
}

/** (max − min) / (max + min) of an image. */
export function contrast(image: number[]): number {
  const max = Math.max(...image);
  const min = Math.min(...image);
  return max + min > 0 ? (max - min) / (max + min) : 0;
}
