/**
 * The next enabled tab from `from` in `step` direction, wrapping around.
 * Returns `from` when no other tab is enabled.
 */
export function nextEnabledIndex(
  items: readonly {disabled?: boolean}[],
  from: number,
  step: 1 | -1,
): number {
  for (let offset = 1; offset <= items.length; offset += 1) {
    const index = (from + step * offset + items.length * offset) % items.length;

    if (!items[index].disabled) {
      return index;
    }
  }

  return from;
}
