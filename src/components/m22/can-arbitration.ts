/** CAN arbitration on the 11-bit identifier: 0 is dominant and wins the bus. */

export const ID_BITS = 11;

/** Identifier as 11 bits, most significant first. */
export function idBits(id: number): number[] {
  return Array.from({ length: ID_BITS }, (_, k) => (id >> (ID_BITS - 1 - k)) & 1);
}

export interface Arbitration {
  /** Level on the bus for each identifier bit: 0 if any contender sends 0. */
  bus: number[];
  /** Position (0…10) where each contender gave up, in the order given; null for the winner. */
  lostAt: (number | null)[];
  /** Index of the winner, or null when nobody transmits. */
  winner: number | null;
}

/**
 * All contenders start together. Each sends its bits and listens: whoever
 * sends a 1 (recessive) and reads a 0 stops at once. Identifiers must differ.
 */
export function arbitrate(ids: number[]): Arbitration {
  const lostAt: (number | null)[] = ids.map(() => null);
  const bits = ids.map(idBits);
  const bus: number[] = [];
  for (let k = 0; k < ID_BITS; k++) {
    const sending = bits.filter((_, i) => lostAt[i] === null).map((b) => b[k]!);
    const level = sending.includes(0) ? 0 : 1;
    bus.push(level);
    bits.forEach((b, i) => {
      if (lostAt[i] === null && b[k] !== level) lostAt[i] = k;
    });
  }
  const winner = lostAt.indexOf(null);
  return { bus, lostAt, winner: winner < 0 ? null : winner };
}

export const hexId = (id: number) => `0x${id.toString(16).toUpperCase().padStart(3, '0')}`;
