/** The text a badge shows for a value, or `undefined` for a dot. */
export function formatBadgeText(
  text: string | number | undefined,
  max: number,
): string | undefined {
  if (text === undefined || text === '') {
    return undefined;
  }

  return typeof text === 'number' && text > max ? `${max}+` : String(text);
}
