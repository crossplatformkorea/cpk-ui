// A drag past this share of the sheet's height, or faster than this, closes it.
const DISMISS_DISTANCE = 0.3;
const DISMISS_VELOCITY = 0.8;

/** Whether a drag that ended at `dy` with velocity `vy` should close the sheet. */
export function shouldDismissSheet(
  dy: number,
  vy: number,
  sheetHeight: number,
): boolean {
  return dy > sheetHeight * DISMISS_DISTANCE || vy > DISMISS_VELOCITY;
}
