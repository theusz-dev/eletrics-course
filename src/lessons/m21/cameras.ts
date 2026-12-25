/**
 * Lesson 21.6: how much detail a camera gets at a distance (pixels per metre
 * of the scene), and how much disk the recording takes.
 */
export const LARGURAS = { 'Full HD (1920)': 1920, '4 MP (2560)': 2560, '4K (3840)': 3840 } as const;

/** Reference values of the DORI scale (pixels per metre). */
export const DORI = [
  { nivel: 'Identificar', ppm: 250, texto: 'dá para dizer com segurança quem é' },
  { nivel: 'Reconhecer', ppm: 125, texto: 'dá para reconhecer alguém que você já conhece' },
  { nivel: 'Observar', ppm: 62, texto: 'dá para ver roupa e o que a pessoa faz' },
  { nivel: 'Detectar', ppm: 25, texto: 'dá para ver que há alguém' },
] as const;

/** Width of the scene at `distancia` metres, for a horizontal angle of view. */
export const larguraDaCena = (distancia: number, angulo: number) =>
  2 * distancia * Math.tan((angulo * Math.PI) / 360);

export const pixelsPorMetro = (pixels: number, distancia: number, angulo: number) =>
  pixels / larguraDaCena(distancia, angulo);

export const nivel = (ppm: number) => DORI.find((d) => ppm >= d.ppm) ?? null;

/** Disk space (GB) of continuous recording at `mbits` Mbit/s. */
export const gigabytes = (mbits: number, cameras: number, dias: number) =>
  ((mbits / 8) * 86_400 * dias * cameras) / 1000;
