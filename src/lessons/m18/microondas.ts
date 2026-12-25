/**
 * The three door switches of a microwave oven (lesson 18.8). Opening the door
 * opens the primary, then the secondary, and only then closes the monitor.
 * If both interlocks are welded, the monitor shorts the line and the fuse
 * blows: the oven cannot heat with the door open. The control is taken in
 * the worst case, still asking for heat.
 */
export type DoorFault = 'nenhum' | 'primaria' | 'ambas';

/** Door opening (mm) at which each switch changes. */
export const PRIMARY_OPENS = 2;
export const SECONDARY_OPENS = 4;
export const MONITOR_CLOSES = 6;
export const DOOR_MAX = 10;

export interface DoorState {
  primary: boolean;
  secondary: boolean;
  monitor: boolean;
  /** Mains reaches the high-voltage transformer. */
  heating: boolean;
  /** The monitor shorts the line through the two welded switches. */
  short: boolean;
}

export function doorState(mm: number, fault: DoorFault, blown: boolean): DoorState {
  const primary = fault !== 'nenhum' || mm < PRIMARY_OPENS;
  const secondary = fault === 'ambas' || mm < SECONDARY_OPENS;
  const monitor = mm >= MONITOR_CLOSES;
  const path = primary && secondary && !blown;
  return { primary, secondary, monitor, heating: path && !monitor, short: path && monitor };
}
