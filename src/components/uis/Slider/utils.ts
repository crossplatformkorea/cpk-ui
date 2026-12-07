export const THUMB_SIZE = 24;

/** Limits a value to the range and, with a step, to the nearest allowed value. */
export function snapSliderValue(
  value: number,
  minimumValue: number,
  maximumValue: number,
  step: number,
): number {
  const clamped = Math.min(
    maximumValue,
    Math.max(minimumValue, Number.isFinite(value) ? value : minimumValue),
  );

  if (!(step > 0)) {
    return clamped;
  }

  const snapped =
    minimumValue + Math.round((clamped - minimumValue) / step) * step;
  // Rounds away floating point noise such as 0.30000000000000004.
  const decimals = Math.max(
    (String(step).split('.')[1] ?? '').length,
    (String(minimumValue).split('.')[1] ?? '').length,
  );

  return Math.min(maximumValue, Number(snapped.toFixed(decimals)));
}

/** The value under a horizontal position on a track of the given width. */
export function sliderValueAt(
  x: number,
  width: number,
  minimumValue: number,
  maximumValue: number,
  step: number,
  isRTL: boolean,
): number {
  const travel = width - THUMB_SIZE;

  if (!(travel > 0)) {
    return minimumValue;
  }

  const fraction = Math.min(1, Math.max(0, (x - THUMB_SIZE / 2) / travel));

  return snapSliderValue(
    minimumValue +
      (isRTL ? 1 - fraction : fraction) * (maximumValue - minimumValue),
    minimumValue,
    maximumValue,
    step,
  );
}
