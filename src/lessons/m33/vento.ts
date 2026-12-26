/**
 * Lessons 33.7 and 33.8: the power in the wind, the rotor's power
 * coefficient, the power curve of a turbine, the energy of a year with a
 * Weibull wind distribution and the operating regions of the pitch control.
 * Pure functions, tested in m33.test.ts.
 */

/** Air density at sea level, 15 °C (kg/m³). */
export const AIR = 1.225;
/** Betz limit: the most a rotor can take from the wind. */
export const BETZ = 16 / 27;
/** Generator, gearbox and converter efficiency, typical. */
export const DRIVE = 0.94;

/** Power in the wind through an area (W): ½·ρ·A·v³. */
export function windPower(v: number, area: number, rho = AIR): number {
  return 0.5 * rho * area * v ** 3;
}

export const sweptArea = (diameter: number) => (Math.PI * diameter * diameter) / 4;

/**
 * Power coefficient of a generic three-blade rotor at tip speed ratio λ and
 * pitch β (degrees). Heier's empirical curve, stretched so the optimum sits at
 * λ ≈ 8 with Cp ≈ 0,48, like a modern rotor.
 */
export function cp(lambda: number, beta = 0): number {
  const l = lambda * 0.79;
  const inv = 1 / (l + 0.08 * beta) - 0.035 / (beta ** 3 + 1);
  if (inv <= 0) return 0;
  const li = 1 / inv;
  const c = 1.1 * 0.22 * (116 / li - 0.4 * beta - 5) * Math.exp(-12.5 / li);
  return Math.max(c, 0);
}

/** Tip speed ratio where cp(λ, 0) peaks, and the peak. */
export const LAMBDA_OPT = (() => {
  let best = 0;
  let at = 0;
  for (let l = 2; l <= 14; l += 0.01) {
    const c = cp(l, 0);
    if (c > best) {
      best = c;
      at = l;
    }
  }
  return at;
})();
export const CP_MAX = cp(LAMBDA_OPT, 0);

export interface WindTurbine {
  /** Rotor diameter (m). */
  diameter: number;
  /** Rated power (W). */
  rated: number;
  /** Cut-in and cut-out wind speeds (m/s). */
  cutIn?: number;
  cutOut?: number;
  /** Largest blade tip speed (m/s): limits the rotor speed (noise, erosion). */
  tipMax?: number;
}

export const TYPICAL_TURBINE: WindTurbine = {
  diameter: 150,
  rated: 5e6,
  cutIn: 3,
  cutOut: 25,
  tipMax: 75,
};

/** Electric power of the turbine at a wind speed (W), with its controls doing their job. */
export function turbinePower(t: WindTurbine, v: number): number {
  return operatingPoint(t, v).power;
}

export type Region = 'parada' | 'otimo' | 'rotacao-maxima' | 'passo' | 'bandeira';

export interface OperatingPoint {
  region: Region;
  power: number;
  rpm: number;
  lambda: number;
  /** Pitch angle (degrees). */
  pitch: number;
  cp: number;
}

/**
 * Below cut-in: stopped. Then the rotor follows the best λ (maximum power
 * tracking) until the tip reaches its speed limit; then the speed holds and
 * λ falls; at rated power the pitch turns the blades to spill the excess;
 * above cut-out the blades go to feather and the rotor stops.
 */
export function operatingPoint(t: WindTurbine, v: number): OperatingPoint {
  const { diameter, rated } = t;
  const cutIn = t.cutIn ?? 3;
  const cutOut = t.cutOut ?? 25;
  const tipMax = t.tipMax ?? 75;
  const r = diameter / 2;
  const area = sweptArea(diameter);
  const rpmOf = (tip: number) => (tip / r) * (60 / (2 * Math.PI));
  if (v < cutIn) return { region: 'parada', power: 0, rpm: 0, lambda: 0, pitch: 0, cp: 0 };
  if (v > cutOut) return { region: 'bandeira', power: 0, rpm: 0, lambda: 0, pitch: 90, cp: 0 };
  const tip = Math.min(LAMBDA_OPT * v, tipMax);
  const lambda = tip / v;
  const c = cp(lambda, 0);
  const free = windPower(v, area) * c * DRIVE;
  if (free <= rated)
    return {
      region: tip < tipMax ? 'otimo' : 'rotacao-maxima',
      power: free,
      rpm: rpmOf(tip),
      lambda,
      pitch: 0,
      cp: c,
    };
  // Pitch to the blade angle that gives exactly the rated power.
  const need = rated / (windPower(v, area) * DRIVE);
  let lo = 0;
  let hi = 45;
  for (let k = 0; k < 50; k++) {
    const mid = (lo + hi) / 2;
    if (cp(lambda, mid) > need) lo = mid;
    else hi = mid;
  }
  return { region: 'passo', power: rated, rpm: rpmOf(tip), lambda, pitch: (lo + hi) / 2, cp: need };
}

/** Wind speed where the turbine first reaches rated power (m/s). */
export function ratedSpeed(t: WindTurbine): number {
  for (let v = 3; v <= 25; v += 0.01) if (turbinePower(t, v) >= t.rated * 0.999) return v;
  return Number.NaN;
}

/** Weibull density of wind speeds with mean `mean` (m/s) and shape `k`. */
export function weibull(v: number, mean: number, k: number): number {
  if (v < 0) return 0;
  const c = mean / gamma(1 + 1 / k);
  return (k / c) * (v / c) ** (k - 1) * Math.exp(-((v / c) ** k));
}

/** Lanczos approximation of the gamma function. */
export function gamma(x: number): number {
  const g = 7;
  const coef = [
    0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313,
    -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6,
    1.5056327351493116e-7,
  ];
  if (x < 0.5) return Math.PI / (Math.sin(Math.PI * x) * gamma(1 - x));
  const y = x - 1;
  let a = coef[0]!;
  const t = y + g + 0.5;
  for (let i = 1; i < g + 2; i++) a += coef[i]! / (y + i);
  return Math.sqrt(2 * Math.PI) * t ** (y + 0.5) * Math.exp(-t) * a;
}

export interface YearlyWind {
  /** Energy of a year (MWh). */
  energy: number;
  capacityFactor: number;
}

/** Energy in a year at a site with mean wind `mean` and Weibull shape `k`. */
export function annualWindEnergy(t: WindTurbine, mean: number, k: number): YearlyWind {
  const dv = 0.1;
  let avg = 0;
  for (let v = dv / 2; v < 35; v += dv) avg += turbinePower(t, v) * weibull(v, mean, k) * dv;
  const energy = (avg * 8760) / 1e6;
  return { energy, capacityFactor: avg / t.rated };
}

/** Wind speed at another height (power law, α typical of open land). */
export function windAtHeight(vRef: number, hRef: number, h: number, alpha = 0.14): number {
  return vRef * (h / hRef) ** alpha;
}
