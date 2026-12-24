/** Key pressed, from the impedance of the speed coil (0, about 150 Ω and about 190 Ω). */
export function speedKey(coilVolts: number, current: number): number {
  if (current < 0.02) return 0;
  const z = Math.abs(coilVolts) / current;
  return z < 60 ? 3 : z < 170 ? 2 : 1;
}
