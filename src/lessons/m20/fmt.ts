import { NBSP, formatNumber } from '../m00/formato';

export const fmt = (value: number, unit: string, decimals = 0) =>
  `${formatNumber(value, decimals)}${NBSP}${unit}`;
