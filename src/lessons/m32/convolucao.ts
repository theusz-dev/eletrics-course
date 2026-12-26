/**
 * Lesson 32.7: how a convolutional network looks at an image. A 12 × 12
 * grey image, a 3 × 3 filter that slides over it (each output pixel is the
 * sum of the nine products), ReLU that keeps only the positive answers and
 * 2 × 2 max pooling that halves the size.
 */

export const SIZE = 12;

const parse = (rows: string[]) => rows.map((r) => [...r].map((c) => (c === '#' ? 1 : 0)));

export const IMAGES = {
  pessoa: {
    label: 'Pessoa',
    pixels: parse([
      '............',
      '.....##.....',
      '.....##.....',
      '......#.....',
      '...######...',
      '..#..##..#..',
      '.....##.....',
      '.....##.....',
      '....#..#....',
      '....#..#....',
      '...#....#...',
      '............',
    ]),
  },
  janela: {
    label: 'Janela',
    pixels: parse([
      '............',
      '.##########.',
      '.#....#...#.',
      '.#....#...#.',
      '.#....#...#.',
      '.##########.',
      '.#....#...#.',
      '.#....#...#.',
      '.#....#...#.',
      '.##########.',
      '............',
      '............',
    ]),
  },
  escada: {
    label: 'Escada',
    pixels: parse([
      '............',
      '.........##.',
      '.........#..',
      '.......###..',
      '.......#....',
      '.....###....',
      '.....#......',
      '...###......',
      '...#........',
      '.###........',
      '.#..........',
      '............',
    ]),
  },
} as const;

export type ImageId = keyof typeof IMAGES;

export const KERNELS = {
  vertical: {
    label: 'Bordas verticais',
    k: [
      [-1, 0, 1],
      [-1, 0, 1],
      [-1, 0, 1],
    ],
  },
  horizontal: {
    label: 'Bordas horizontais',
    k: [
      [-1, -1, -1],
      [0, 0, 0],
      [1, 1, 1],
    ],
  },
  diagonal: {
    label: 'Diagonal',
    k: [
      [0, 1, 1],
      [-1, 0, 1],
      [-1, -1, 0],
    ],
  },
  ponto: {
    label: 'Ponto isolado',
    k: [
      [-1, -1, -1],
      [-1, 8, -1],
      [-1, -1, -1],
    ],
  },
} as const;

export type KernelId = keyof typeof KERNELS;

/** "Valid" convolution (no padding): a 12 × 12 image gives a 10 × 10 map. */
export function convolve(img: readonly (readonly number[])[], k: readonly (readonly number[])[]) {
  const n = img.length - 2;
  return Array.from({ length: n }, (_, r) =>
    Array.from({ length: n }, (_, c) => {
      let s = 0;
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) s += img[r + i]![c + j]! * k[i]![j]!;
      return s;
    }),
  );
}

export const relu = (m: number[][]) => m.map((r) => r.map((v) => Math.max(0, v)));

export function maxPool(m: number[][]) {
  const n = Math.floor(m.length / 2);
  return Array.from({ length: n }, (_, r) =>
    Array.from({ length: n }, (_, c) =>
      Math.max(
        m[2 * r]![2 * c]!,
        m[2 * r]![2 * c + 1]!,
        m[2 * r + 1]![2 * c]!,
        m[2 * r + 1]![2 * c + 1]!,
      ),
    ),
  );
}

/** Multiplications one filter does over an image of side `size`. */
export const multiplications = (size: number) => (size - 2) ** 2 * 9;
