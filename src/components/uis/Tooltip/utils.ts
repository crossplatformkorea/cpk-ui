// The bubble is centered in a box of this width, which keeps its text from
// wrapping at the width of a small anchor.
export const MAX_WIDTH = 240;
const WINDOW_MARGIN = 8;

/**
 * The horizontal offset of the tooltip box from its anchor: the bubble is
 * centered on the anchor, then moved as far as needed to stay in the window.
 */
export function tooltipOffset(
  anchorX: number,
  anchorWidth: number,
  windowWidth: number,
  bubbleWidth: number = MAX_WIDTH,
): number {
  const centered = (anchorWidth - MAX_WIDTH) / 2;
  // The bubble sits in the middle of the box.
  const bubbleLeft = anchorX + centered + (MAX_WIDTH - bubbleWidth) / 2;
  const min = WINDOW_MARGIN;
  const max = Math.max(min, windowWidth - WINDOW_MARGIN - bubbleWidth);

  return centered + Math.min(max, Math.max(min, bubbleLeft)) - bubbleLeft;
}
