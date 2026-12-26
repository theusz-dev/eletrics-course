/**
 * Lesson 31.7: where to point a dish at a geostationary satellite. Spherical
 * Earth, station at sea level, vectors in an Earth-centred frame turned into
 * east, north and up at the station. Azimuth is from true north, clockwise.
 * Also the LNB's conversion of the satellite band to the cable band.
 */

const RE = 6378.137;
const RGEO = 42164;
const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;

export const CITIES = [
  { id: 'manaus', label: 'Manaus (AM)', lat: -3.12, lon: -60.02 },
  { id: 'belem', label: 'Belém (PA)', lat: -1.46, lon: -48.49 },
  { id: 'fortaleza', label: 'Fortaleza (CE)', lat: -3.73, lon: -38.52 },
  { id: 'recife', label: 'Recife (PE)', lat: -8.05, lon: -34.88 },
  { id: 'salvador', label: 'Salvador (BA)', lat: -12.97, lon: -38.5 },
  { id: 'cuiaba', label: 'Cuiabá (MT)', lat: -15.6, lon: -56.1 },
  { id: 'brasilia', label: 'Brasília (DF)', lat: -15.79, lon: -47.88 },
  { id: 'sao-paulo', label: 'São Paulo (SP)', lat: -23.55, lon: -46.63 },
  { id: 'curitiba', label: 'Curitiba (PR)', lat: -25.43, lon: -49.27 },
  { id: 'porto-alegre', label: 'Porto Alegre (RS)', lat: -30.03, lon: -51.23 },
] as const;

export type CityId = (typeof CITIES)[number]['id'];

export interface Pointing {
  azimuthDeg: number;
  elevationDeg: number;
  rangeKm: number;
}

/** Pointing from a station (latitude, longitude) to a satellite at a longitude (east positive). */
export function pointing(lat: number, lon: number, satLon: number): Pointing {
  const phi = rad(lat);
  const lam = rad(lon);
  const station = [
    RE * Math.cos(phi) * Math.cos(lam),
    RE * Math.cos(phi) * Math.sin(lam),
    RE * Math.sin(phi),
  ];
  const sat = [RGEO * Math.cos(rad(satLon)), RGEO * Math.sin(rad(satLon)), 0];
  const d = sat.map((v, i) => v - station[i]!);
  const east = -Math.sin(lam) * d[0]! + Math.cos(lam) * d[1]!;
  const north =
    -Math.sin(phi) * Math.cos(lam) * d[0]! -
    Math.sin(phi) * Math.sin(lam) * d[1]! +
    Math.cos(phi) * d[2]!;
  const up =
    Math.cos(phi) * Math.cos(lam) * d[0]! +
    Math.cos(phi) * Math.sin(lam) * d[1]! +
    Math.sin(phi) * d[2]!;
  const rangeKm = Math.hypot(east, north, up);
  const azimuthDeg = (deg(Math.atan2(east, north)) + 360) % 360;
  const elevationDeg = deg(Math.asin(up / rangeKm));
  return { azimuthDeg, elevationDeg, rangeKm };
}

export const pointingFrom = (city: CityId, satLon: number) => {
  const c = CITIES.find((x) => x.id === city)!;
  return pointing(c.lat, c.lon, satLon);
};

/** Rough compass name of an azimuth. */
export function compass(az: number): string {
  const names = ['norte', 'nordeste', 'leste', 'sudeste', 'sul', 'sudoeste', 'oeste', 'noroeste'];
  return names[Math.round(az / 45) % 8]!;
}

/** Frequency on the cable (MHz): the LNB subtracts its local oscillator, or the other way round. */
export const intermediate = (fMHz: number, loMHz: number) => Math.abs(fMHz - loMHz);
