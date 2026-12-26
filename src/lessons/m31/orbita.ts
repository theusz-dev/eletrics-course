/**
 * Lessons 31.1 to 31.3: circular orbits around a spherical Earth. Period and
 * speed from Kepler's third law, the time in the Earth's shadow (cylindrical
 * shadow, sun in the orbit plane unless a beta angle is given), how long a
 * station sees an overhead pass and the delay of a signal. Earth rotation is
 * left out, which is what the lessons say.
 */

/** Earth's gravitational parameter (km³/s²). */
export const MU = 398600.4418;
/** Mean Earth radius (km). */
export const EARTH_RADIUS = 6371;
/** Speed of light (km/s). */
export const C_KM_S = 299792.458;

const rad = (deg: number) => (deg * Math.PI) / 180;

export const orbitRadius = (hKm: number) => EARTH_RADIUS + hKm;

/** Orbital period (s). */
export const period = (hKm: number) => 2 * Math.PI * Math.sqrt(orbitRadius(hKm) ** 3 / MU);

/** Orbital speed (km/s). */
export const speed = (hKm: number) => Math.sqrt(MU / orbitRadius(hKm));

/**
 * Fraction of the orbit in the Earth's shadow. Beta is the angle between the
 * orbit plane and the sun: at 0 the eclipse is longest, and above a certain
 * beta the satellite stays in the sun all the time.
 */
export function eclipseFraction(hKm: number, betaDeg = 0): number {
  const a = orbitRadius(hKm);
  const x = Math.sqrt(hKm * hKm + 2 * EARTH_RADIUS * hKm) / (a * Math.cos(rad(betaDeg)));
  return x >= 1 ? 0 : Math.acos(x) / Math.PI;
}

/** Earth central angle (rad) from a station to the edge of what it sees above a minimum elevation. */
export function coverageAngle(hKm: number, minElevationDeg = 0): number {
  const e = rad(minElevationDeg);
  return Math.acos((EARTH_RADIUS * Math.cos(e)) / orbitRadius(hKm)) - e;
}

/** Longest pass (s): the satellite goes right overhead, above a minimum elevation. */
export const passDuration = (hKm: number, minElevationDeg = 0) =>
  ((2 * coverageAngle(hKm, minElevationDeg)) / (2 * Math.PI)) * period(hKm);

/** Distance (km) from a station to a satellite seen at a given elevation. */
export function slantRange(hKm: number, elevationDeg: number): number {
  const a = orbitRadius(hKm);
  const e = rad(elevationDeg);
  return Math.sqrt(a * a - (EARTH_RADIUS * Math.cos(e)) ** 2) - EARTH_RADIUS * Math.sin(e);
}

/** One-way delay (s) over a distance in km. */
export const delay = (dKm: number) => dKm / C_KM_S;

/** Orbits per day. */
export const orbitsPerDay = (hKm: number) => 86400 / period(hKm);

export const ORBITS = [
  { id: 'estacao', label: 'Estação espacial', hKm: 420 },
  { id: 'cubesat', label: 'CubeSat típico', hKm: 500 },
  { id: 'internet', label: 'Constelação de internet', hKm: 550 },
  { id: 'gps', label: 'GPS', hKm: 20200 },
  { id: 'geo', label: 'Geoestacionário', hKm: 35786 },
] as const;

export interface OrbitSummary {
  periodMin: number;
  speedKmS: number;
  eclipseMin: number;
  sunMin: number;
  orbitsPerDay: number;
  /** Longest pass above 10° of elevation (min), or Infinity when the satellite never sets. */
  passMin: number;
  /** Round trip ground–satellite–ground at the zenith (ms). */
  roundTripMs: number;
}

export function summary(hKm: number): OrbitSummary {
  const t = period(hKm);
  const f = eclipseFraction(hKm);
  // Within 1 % of a sidereal day the satellite hangs still over the equator.
  const geo = Math.abs(t - 86164) < 860;
  return {
    periodMin: t / 60,
    speedKmS: speed(hKm),
    eclipseMin: (f * t) / 60,
    sunMin: ((1 - f) * t) / 60,
    orbitsPerDay: orbitsPerDay(hKm),
    passMin: geo ? Infinity : passDuration(hKm, 10) / 60,
    roundTripMs: 2 * delay(hKm) * 1000,
  };
}
