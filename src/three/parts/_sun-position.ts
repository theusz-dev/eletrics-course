/**
 * Where the sun is, from latitude, day of the year and solar time (the usual
 * textbook formulas: Cooper's declination, the hour angle). Pure functions,
 * shared by the solar scenes and by the lessons that compute irradiation.
 * Angles in degrees; azimuth clockwise from north (north 0, east 90, west 270).
 */
const RAD = Math.PI / 180;

/** Representative day of each month (Klein): its sun is the month's average. */
export const MEAN_DAY = [17, 47, 75, 105, 135, 162, 198, 228, 258, 288, 318, 344] as const;

/** Tilt of the sun's path on day `n` of the year. */
export function declination(n: number): number {
  return 23.45 * Math.sin(((360 * (284 + n)) / 365) * RAD);
}

export interface SunPosition {
  /** Height above the horizon (negative at night). */
  altitude: number;
  azimuth: number;
}

export function sunPosition(latitude: number, day: number, hour: number): SunPosition {
  const lat = latitude * RAD;
  const dec = declination(day) * RAD;
  const w = (hour - 12) * 15 * RAD;
  // Components towards the east, the north and straight up.
  const east = -Math.cos(dec) * Math.sin(w);
  const north = Math.cos(lat) * Math.sin(dec) - Math.sin(lat) * Math.cos(dec) * Math.cos(w);
  const up = Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(w);
  const azimuth = (Math.atan2(east, north) / RAD + 360) % 360;
  return { altitude: Math.asin(Math.max(-1, Math.min(1, up))) / RAD, azimuth };
}

/** Solar times of sunrise and sunset. */
export function daylight(latitude: number, day: number): { rise: number; set: number } {
  const x = -Math.tan(latitude * RAD) * Math.tan(declination(day) * RAD);
  const half = Math.acos(Math.max(-1, Math.min(1, x))) / RAD / 15;
  return { rise: 12 - half, set: 12 + half };
}

/**
 * Unit vector towards the sun in the frame of a building whose front (+Z)
 * faces `facing`: X to the right of who looks at the front, Y up.
 */
export function sunVector(sun: SunPosition, facing: number): [number, number, number] {
  const turn = (sun.azimuth - facing) * RAD;
  const flat = Math.cos(sun.altitude * RAD);
  return [-Math.sin(turn) * flat, Math.sin(sun.altitude * RAD), Math.cos(turn) * flat];
}

/** Cosine of the angle between the sun and the normal of a plane (0 when the sun is behind it). */
export function incidence(sun: SunPosition, facing: number, tilt: number): number {
  const [, y, z] = sunVector(sun, facing);
  return Math.max(0, y * Math.cos(tilt * RAD) + z * Math.sin(tilt * RAD));
}
