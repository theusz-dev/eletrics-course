/**
 * Lesson 34.6: what a 6,1" phone screen draws, OLED against LCD, and how
 * an OLED ages where an image stays still. Values are typical, rounded for
 * the lesson: the LCD spends a fixed amount on its backlight whatever the
 * image; the OLED spends on each subpixel in proportion to its light, and
 * blue is the least efficient. Ageing follows the usual lifetime rule: at
 * full brightness a subpixel loses half its light after T50 hours, and the
 * time stretches as (1/brightness)^1,7 at lower brightness.
 */

export interface Picture {
  id: string;
  label: string;
  /** Average light of the red, green and blue subpixels (0 to 1). */
  rgb: [number, number, number];
}

export const PICTURES: Picture[] = [
  { id: 'branca', label: 'Página branca', rgb: [1, 1, 1] },
  { id: 'foto', label: 'Foto colorida', rgb: [0.45, 0.4, 0.3] },
  { id: 'escuro', label: 'Aplicativo no modo escuro', rgb: [0.08, 0.08, 0.08] },
  { id: 'noite', label: 'Vídeo de cena noturna', rgb: [0.03, 0.04, 0.06] },
];

/** Circuits of the panel (drivers, controller), on with any image (W). */
export const PANEL_BASE = 0.25;
/** LCD backlight at full brightness (W). */
export const LCD_BACKLIGHT = 1.2;
/** OLED subpixels at full brightness on a full white screen (W): red, green, blue. */
export const OLED_FULL: [number, number, number] = [0.6, 0.4, 1.0];

export const findPicture = (id: string) => PICTURES.find((p) => p.id === id)!;

/** LCD power (W) at a brightness from 0 to 1: the image does not matter. */
export const lcdPower = (brightness: number) => PANEL_BASE + LCD_BACKLIGHT * brightness;

/** OLED power (W) for a picture at a brightness from 0 to 1. */
export const oledPower = (p: Picture, brightness: number) =>
  PANEL_BASE + brightness * p.rgb.reduce((s, v, i) => s + v * OLED_FULL[i]!, 0);

/** Hours for each colour to fall to half its light at full brightness (typical). */
export const T50: [number, number, number] = [40000, 60000, 15000];

/** Light left (fraction) after some hours lit at an average level (0 to 1). */
export function lightLeft(hours: number, level: number, color: 0 | 1 | 2): number {
  if (level <= 0) return 1;
  const stress = Math.pow(level, 1.7);
  return Math.pow(0.5, (hours * stress) / T50[color]);
}

/**
 * A white status bar shown at the screen brightness for `hours`, while the
 * rest of the screen averages `rest` of it. Returns how much weaker the bar's
 * blue is than the blue around it: from about 2 to 3 %, the mark shows on a
 * plain grey background.
 */
export function burnIn(hours: number, brightness: number, rest = 0.3): number {
  const bar = lightLeft(hours, brightness, 2);
  const around = lightLeft(hours, brightness * rest, 2);
  return 1 - bar / around;
}

/** The mark becomes visible on a plain background around this difference. */
export const VISIBLE_MARK = 0.025;
