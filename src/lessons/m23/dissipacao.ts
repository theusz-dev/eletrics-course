/*
 * 23.7: heat in the output transistors of an amplifier driving a sine into a
 * resistive load from a symmetric supply ±Vcc. Ideal stages (no saturation
 * voltage), a rest current in class AB and a typical efficiency in class D.
 * Temperatures come from the usual chain of thermal resistances of a TO-220.
 */
export const LOAD = 8;
/** Rest current of each class AB transistor (A), typical. */
export const REST_CURRENT = 0.03;
/** Efficiency of a class D stage and its consumption with no sound (W), typical. */
export const CLASS_D = { efficiency: 0.9, idle: 0.3 };
/** Junction to case, case to heatsink (mica and paste) and junction to air, TO-220 (°C/W), typical. */
export const R_JUNCTION_CASE = 2;
export const R_CASE_SINK = 1;
export const R_JUNCTION_AIR = 62;
export const MAX_JUNCTION = 150;

export type Class = 'a' | 'ab' | 'd';

export interface Stage {
  classe: Class;
  /** Supply of each rail (V). */
  vcc: number;
  /** Average power into the load (W). */
  output: number;
  /** Heatsink thermal resistance (°C/W); null without a heatsink. */
  heatsink: number | null;
  ambient: number;
}

export interface StageResult {
  /** Largest sine power this supply allows (W). */
  maxOutput: number;
  output: number;
  supply: number;
  /** Heat in all the output transistors (W). */
  heat: number;
  efficiency: number;
  /** Junction temperature of each output transistor (°C). */
  junction: number;
}

export function stage(s: Stage): StageResult {
  const maxOutput = (s.vcc * s.vcc) / (2 * LOAD);
  const output = Math.min(s.output, maxOutput);
  const peak = Math.sqrt(2 * output * LOAD);
  let supply: number;
  if (s.classe === 'a') supply = (s.vcc * s.vcc) / LOAD;
  else if (s.classe === 'ab')
    supply = Math.max((2 * s.vcc * peak) / (Math.PI * LOAD), 2 * s.vcc * REST_CURRENT);
  else supply = output / CLASS_D.efficiency + CLASS_D.idle;
  const heat = supply - output;
  // Two transistors share the heat; without a heatsink each one has its own path to the air.
  const each = heat / 2;
  const junction =
    s.heatsink === null
      ? s.ambient + each * R_JUNCTION_AIR
      : s.ambient + heat * s.heatsink + each * (R_JUNCTION_CASE + R_CASE_SINK);
  return { maxOutput, output, supply, heat, efficiency: output / supply, junction };
}
