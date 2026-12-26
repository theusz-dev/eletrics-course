/**
 * Lesson 31.6: one pass of a low satellite over a station. The ground track
 * passes at a fixed Earth central angle from the station, chosen so that the
 * pass peaks at the asked elevation. Earth rotation is left out. Returns the
 * elevation, the distance and the Doppler shift along the pass.
 */
import { C_KM_S, EARTH_RADIUS, coverageAngle, orbitRadius, period } from './orbita';

export interface PassPoint {
  /** Seconds from the closest approach (negative before it). */
  t: number;
  elevationDeg: number;
  rangeKm: number;
  /** Range rate (km/s), negative while the satellite comes closer. */
  rangeRate: number;
  /** Doppler shift (Hz) at the given frequency. */
  dopplerHz: number;
}

export interface Pass {
  points: PassPoint[];
  durationS: number;
  maxDopplerHz: number;
  /** Fastest change of the Doppler (Hz/s), at the closest approach. */
  maxRateHzS: number;
}

export function pass(hKm: number, maxElevationDeg: number, fMHz: number, samples = 121): Pass {
  const a = orbitRadius(hKm);
  const R = EARTH_RADIUS;
  const w = (2 * Math.PI) / period(hKm);
  const beta = coverageAngle(hKm, maxElevationDeg);
  const horizon = Math.acos(R / a);
  const thetaMax = Math.acos(Math.min(1, Math.cos(horizon) / Math.cos(beta)));
  const points: PassPoint[] = [];
  for (let k = 0; k < samples; k++) {
    const theta = -thetaMax + (2 * thetaMax * k) / (samples - 1);
    const cosPsi = Math.cos(beta) * Math.cos(theta);
    const rangeKm = Math.sqrt(R * R + a * a - 2 * R * a * cosPsi);
    const elevationDeg = (Math.asin((a * cosPsi - R) / rangeKm) * 180) / Math.PI;
    const rangeRate = (R * a * Math.cos(beta) * Math.sin(theta) * w) / rangeKm;
    points.push({
      t: theta / w,
      elevationDeg,
      rangeKm,
      rangeRate,
      dopplerHz: (-fMHz * 1e6 * rangeRate) / C_KM_S,
    });
  }
  const maxDopplerHz = Math.max(...points.map((p) => Math.abs(p.dopplerHz)));
  // Doppler slope at the closest approach: d(range rate)/dt there is R·a·cosβ·w²/ρ.
  const rMin = Math.sqrt(R * R + a * a - 2 * R * a * Math.cos(beta));
  const maxRateHzS = (fMHz * 1e6 * ((R * a * Math.cos(beta) * w * w) / rMin)) / C_KM_S;
  return { points, durationS: (2 * thetaMax) / w, maxDopplerHz, maxRateHzS };
}
