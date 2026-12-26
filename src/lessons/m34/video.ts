/**
 * Lesson 34.9: how many bits per second an image stream needs and which
 * interface can carry it. The image data (width × height × refresh × bits
 * per pixel) gets about 5 % more for the intervals between lines and frames,
 * with the reduced intervals that modern screens use. Capacities are the
 * usable data rates of each interface, typical.
 */

export interface Resolution {
  id: string;
  label: string;
  width: number;
  height: number;
}

export const RESOLUTIONS: Resolution[] = [
  { id: 'oled-128', label: '128 × 64 (OLED pequeno)', width: 128, height: 64 },
  { id: 'qvga', label: '320 × 240 (tela de 2,8")', width: 320, height: 240 },
  { id: 'hd', label: '1280 × 720 (HD)', width: 1280, height: 720 },
  { id: 'fhd', label: '1920 × 1080 (Full HD)', width: 1920, height: 1080 },
  { id: '4k', label: '3840 × 2160 (4K)', width: 3840, height: 2160 },
  { id: '8k', label: '7680 × 4320 (8K)', width: 7680, height: 4320 },
];

export const DEPTHS = [
  { bits: 1, label: '1 bit (aceso ou apagado)' },
  { bits: 16, label: '16 bits (65 mil cores)' },
  { bits: 24, label: '24 bits (8 bits por cor)' },
  { bits: 30, label: '30 bits (10 bits por cor, HDR)' },
];

export const RATES = [30, 60, 120, 144, 240];

/** Extra for the intervals between lines and frames. */
export const BLANKING = 1.05;

export interface Interface {
  id: string;
  label: string;
  /** Usable data rate (bit/s). */
  capacity: number;
}

export const INTERFACES: Interface[] = [
  { id: 'i2c', label: 'I²C rápido', capacity: 0.4e6 },
  { id: 'spi', label: 'SPI de display pequeno', capacity: 40e6 },
  { id: 'dsi', label: 'MIPI DSI, 4 vias', capacity: 6e9 },
  { id: 'hdmi14', label: 'HDMI 1.4', capacity: 8.16e9 },
  { id: 'hdmi20', label: 'HDMI 2.0', capacity: 14.4e9 },
  { id: 'dp14', label: 'DisplayPort 1.4', capacity: 25.92e9 },
  { id: 'hdmi21', label: 'HDMI 2.1', capacity: 42.67e9 },
];

export const findResolution = (id: string) => RESOLUTIONS.find((r) => r.id === id)!;

/** Bits per second for an image stream. */
export const dataRate = (r: Resolution, hz: number, bits: number) =>
  r.width * r.height * hz * bits * BLANKING;

/** Highest refresh (Hz) an interface can carry for a resolution and depth. */
export const maxRefresh = (i: Interface, r: Resolution, bits: number) =>
  i.capacity / (r.width * r.height * bits * BLANKING);

export const fits = (i: Interface, rate: number) => rate <= i.capacity;

/** Bytes of memory to hold one full image (the framebuffer). */
export const framebufferBytes = (r: Resolution, bits: number) => (r.width * r.height * bits) / 8;
