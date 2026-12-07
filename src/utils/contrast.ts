type Rgb = {r: number; g: number; b: number};

const HEX_SHORT = /^#([0-9a-f])([0-9a-f])([0-9a-f])([0-9a-f])?$/i;
const HEX_LONG = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})?$/i;
const RGB_FN = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i;

export function parseColor(color: string): Rgb | null {
  const value = color.trim();
  const short = HEX_SHORT.exec(value);

  if (short) {
    return {
      r: parseInt(short[1] + short[1], 16),
      g: parseInt(short[2] + short[2], 16),
      b: parseInt(short[3] + short[3], 16),
    };
  }

  const long = HEX_LONG.exec(value);

  if (long) {
    return {
      r: parseInt(long[1], 16),
      g: parseInt(long[2], 16),
      b: parseInt(long[3], 16),
    };
  }

  const fn = RGB_FN.exec(value);

  if (fn) {
    return {r: +fn[1], g: +fn[2], b: +fn[3]};
  }

  return null;
}

const srgbToLinear = (channel: number): number =>
  channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;

/** WCAG relative luminance, or `null` when the colour cannot be parsed. */
export function relativeLuminance(color: string): number | null {
  const rgb = parseColor(color);

  if (!rgb) {
    return null;
  }

  return (
    0.2126 * srgbToLinear(rgb.r / 255) +
    0.7152 * srgbToLinear(rgb.g / 255) +
    0.0722 * srgbToLinear(rgb.b / 255)
  );
}

/**
 * The WCAG contrast ratio of two colours, from 1 to 21, or `null` when either
 * cannot be parsed.
 */
export function contrastRatio(a: string, b: string): number | null {
  const first = relativeLuminance(a);
  const second = relativeLuminance(b);

  if (first === null || second === null) {
    return null;
  }

  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}

/**
 * Whichever of two colours has the higher contrast against `background`, or
 * the first when one of the three cannot be parsed.
 */
export function moreReadableOn(
  background: string,
  first: string,
  second: string,
): string {
  const firstRatio = contrastRatio(background, first);
  const secondRatio = contrastRatio(background, second);

  return firstRatio !== null && secondRatio !== null && secondRatio > firstRatio
    ? second
    : first;
}
