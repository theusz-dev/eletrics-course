/**
 * Lesson 20.1: how much sun a roof receives. Monthly means of the daily global
 * irradiation on a horizontal surface come from NASA POWER (climatology 2001 to
 * 2025); they are moved to the plane of the roof with the usual method: Erbs for
 * the diffuse share, Liu and Jordan's isotropic sky, and the beam ratio
 * integrated over the month's representative day. Unit-tested in sol.test.ts.
 */
import { MEAN_DAY, incidence, sunPosition } from '../../three/parts/_sun-position';

export interface City {
  id: string;
  name: string;
  latitude: number;
  /** kWh/m² per day on a horizontal surface, January to December. */
  horizontal: readonly number[];
}

export const CITIES: readonly City[] = [
  {
    id: 'belem',
    name: 'Belém',
    latitude: -1.46,
    horizontal: [4.64, 4.38, 4.55, 4.74, 4.95, 5.32, 5.59, 5.92, 6.02, 5.79, 5.51, 4.95],
  },
  {
    id: 'fortaleza',
    name: 'Fortaleza',
    latitude: -3.73,
    horizontal: [5.63, 5.42, 5.25, 4.84, 5.12, 5.13, 5.51, 6.24, 6.66, 6.69, 6.49, 6.11],
  },
  {
    id: 'recife',
    name: 'Recife',
    latitude: -8.05,
    horizontal: [6.64, 6.58, 6.42, 5.83, 5.06, 4.66, 4.92, 5.66, 6.32, 6.73, 6.99, 6.83],
  },
  {
    id: 'salvador',
    name: 'Salvador',
    latitude: -12.98,
    horizontal: [6.22, 6.09, 5.66, 4.93, 4.2, 3.91, 4.15, 4.63, 5.32, 5.8, 6.0, 6.24],
  },
  {
    id: 'cuiaba',
    name: 'Cuiabá',
    latitude: -15.6,
    horizontal: [5.51, 5.46, 5.48, 5.2, 4.62, 4.56, 4.9, 5.42, 5.21, 5.46, 5.73, 5.66],
  },
  {
    id: 'brasilia',
    name: 'Brasília',
    latitude: -15.79,
    horizontal: [5.87, 5.92, 5.5, 5.34, 4.96, 4.83, 5.14, 5.81, 6.14, 5.96, 5.42, 5.65],
  },
  {
    id: 'belo-horizonte',
    name: 'Belo Horizonte',
    latitude: -19.92,
    horizontal: [5.85, 5.91, 5.25, 4.74, 4.09, 3.86, 4.17, 4.85, 5.31, 5.54, 5.23, 5.48],
  },
  {
    id: 'rio',
    name: 'Rio de Janeiro',
    latitude: -22.91,
    horizontal: [5.78, 5.97, 5.14, 4.52, 3.68, 3.46, 3.64, 4.26, 4.57, 5.0, 5.05, 5.56],
  },
  {
    id: 'sao-paulo',
    name: 'São Paulo',
    latitude: -23.55,
    horizontal: [5.23, 5.44, 4.91, 4.36, 3.52, 3.26, 3.48, 4.15, 4.42, 4.91, 5.23, 5.49],
  },
  {
    id: 'curitiba',
    name: 'Curitiba',
    latitude: -25.43,
    horizontal: [5.48, 5.32, 4.82, 4.03, 3.14, 2.83, 3.14, 3.91, 4.22, 4.65, 5.43, 5.54],
  },
  {
    id: 'porto-alegre',
    name: 'Porto Alegre',
    latitude: -30.03,
    horizontal: [6.53, 5.96, 5.05, 3.93, 2.9, 2.42, 2.64, 3.31, 3.99, 5.04, 6.3, 6.73],
  },
];

export const MONTHS = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
] as const;

export const MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31] as const;

/** Where the slope with the panels looks (azimuth). */
export const FACINGS = [
  { value: 0, label: 'Norte' },
  { value: 90, label: 'Leste' },
  { value: 270, label: 'Oeste' },
  { value: 180, label: 'Sul' },
] as const;

const RAD = Math.PI / 180;
const SOLAR_CONSTANT = 1367;
/** Share of the light the ground reflects. */
const ALBEDO = 0.2;
/** Fraction of the label power that reaches the house (heat, dirt, cables, inverter). */
export const PERFORMANCE = 0.8;

function cosZenith(latitude: number, day: number, hour: number): number {
  return Math.sin(sunPosition(latitude, day, hour).altitude * RAD);
}

/** Irradiation on a horizontal surface above the atmosphere (kWh/m² per day). */
function extraterrestrial(latitude: number, day: number): number {
  const distance = 1 + 0.033 * Math.cos(((360 * day) / 365) * RAD);
  let sum = 0;
  for (let h = 0.05; h < 24; h += 0.1) sum += Math.max(0, cosZenith(latitude, day, h)) * 0.1;
  return (SOLAR_CONSTANT * distance * sum) / 1000;
}

/** Diffuse share of the global irradiation (Erbs, monthly means). */
function diffuseShare(clearness: number, sunsetAngle: number): number {
  const k = Math.min(0.8, Math.max(0.3, clearness));
  return sunsetAngle <= 81.4
    ? 1.391 - 3.56 * k + 4.189 * k ** 2 - 2.137 * k ** 3
    : 1.311 - 3.022 * k + 3.427 * k ** 2 - 1.821 * k ** 3;
}

/** Daily irradiation on the roof in month `m` (0 = January), kWh/m²: the "horas de sol pleno". */
export function onRoof(city: City, m: number, facing: number, tilt: number): number {
  const day = MEAN_DAY[m]!;
  const h = city.horizontal[m]!;
  const sunset =
    Math.acos(
      Math.max(
        -1,
        Math.min(
          1,
          -Math.tan(city.latitude * RAD) *
            Math.tan(23.45 * Math.sin(((360 * (284 + day)) / 365) * RAD) * RAD),
        ),
      ),
    ) / RAD;
  const diffuse = h * diffuseShare(h / extraterrestrial(city.latitude, day), sunset);
  let beamRoof = 0;
  let beamFlat = 0;
  for (let t = 0.05; t < 24; t += 0.1) {
    const sun = sunPosition(city.latitude, day, t);
    if (sun.altitude <= 0) continue;
    beamFlat += Math.sin(sun.altitude * RAD);
    beamRoof += incidence(sun, facing, tilt);
  }
  const cos = Math.cos(tilt * RAD);
  return (
    (h - diffuse) * (beamRoof / beamFlat) + (diffuse * (1 + cos)) / 2 + (h * ALBEDO * (1 - cos)) / 2
  );
}

/** Days-weighted mean of the daily irradiation over the year (kWh/m²). */
export function yearMean(city: City, facing: number, tilt: number): number {
  let sum = 0;
  for (let m = 0; m < 12; m++) sum += onRoof(city, m, facing, tilt) * MONTH_DAYS[m]!;
  return sum / 365;
}

/** Energy of a system of `kwp` kilowatts-peak in a day with `psh` hours of full sun (kWh). */
export const energyPerDay = (kwp: number, psh: number) => kwp * psh * PERFORMANCE;

/** Panels needed to cover `monthly` kWh with panels of `watts` under `psh` hours of sun a day. */
export function panelsNeeded(monthly: number, watts: number, psh: number): number {
  return Math.ceil(monthly / (energyPerDay(watts / 1000, psh) * 30));
}
