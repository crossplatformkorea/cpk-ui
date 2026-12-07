import type {MenuPlacement} from './Menu';

export type Rect = {x: number; y: number; width: number; height: number};
export type Size = {width: number; height: number};

// Space kept between the menu and the window edges, and the anchor.
export const MARGIN = 8;
const GAP = 4;

/** Where the menu goes: next to the anchor, inside the window. */
export function placeMenu(
  anchor: Rect,
  menu: Size,
  window: Size,
  placement: MenuPlacement,
  isRTL: boolean,
): {left: number; top: number} {
  const [side, align] = placement.split('-');
  const clamp = (value: number, max: number): number =>
    Math.max(MARGIN, Math.min(value, max));

  // "start" is the left edge, except in right-to-left layouts.
  const alignLeft = (align === 'start') !== isRTL;
  const left = clamp(
    alignLeft ? anchor.x : anchor.x + anchor.width - menu.width,
    window.width - menu.width - MARGIN,
  );

  const below = anchor.y + anchor.height + GAP;
  const above = anchor.y - GAP - menu.height;
  const fitsBelow = below + menu.height <= window.height - MARGIN;
  const fitsAbove = above >= MARGIN;
  const preferred = side === 'bottom' ? below : above;
  const fits = side === 'bottom' ? fitsBelow : fitsAbove;
  const otherFits = side === 'bottom' ? fitsAbove : fitsBelow;
  const other = side === 'bottom' ? above : below;

  return {
    left,
    top: clamp(
      fits || !otherFits ? preferred : other,
      window.height - menu.height - MARGIN,
    ),
  };
}
