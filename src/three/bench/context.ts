import type { ParamValue, SimFrame } from '../../engine/contract';
import type { BenchContext } from './types';

/** Parameters and live readings of one element, as the device files read them. */
export function benchContext(
  id: string,
  params: Record<string, ParamValue>,
  frame: SimFrame | null,
): BenchContext {
  return {
    params,
    num: (param, fallback = 0) => {
      const v = Number(params[param]);
      return Number.isFinite(v) ? v : fallback;
    },
    on: (param) => params[param] === true || params[param] === 'true',
    read: (readout, step = 0, fallback = 0) => {
      const v = frame?.readouts[`${id}.${readout}`];
      if (typeof v !== 'number' || !Number.isFinite(v)) return fallback;
      return step > 0 ? Number((Math.round(v / step) * step).toPrecision(10)) : v;
    },
    flag: (readout) => {
      const v = frame?.readouts[`${id}.${readout}`];
      return v === undefined ? params[readout] === true : v === true;
    },
  };
}
