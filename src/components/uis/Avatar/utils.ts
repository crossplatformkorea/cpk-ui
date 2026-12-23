import type {ImageSourcePropType} from 'react-native';

/**
 * The first character of the first and of the last word of a name, so
 * "Ada Lovelace" gives "AL" and "효찬" gives "효".
 */
export function getInitials(name: string | undefined): string {
  const words = (name ?? '').trim().split(/\s+/).filter(Boolean);

  if (words.length === 0) {
    return '';
  }

  // Array.from keeps a surrogate pair together.
  const first = Array.from(words[0])[0];
  const last = words.length > 1 ? Array.from(words[words.length - 1])[0] : '';

  return `${first}${last}`.toLocaleUpperCase();
}

/**
 * Whether two sources name the same image. A source is often written inline,
 * which makes it a new object on every render.
 */
export function isSameSource(
  a: ImageSourcePropType | undefined,
  b: ImageSourcePropType | undefined,
): boolean {
  return a === b || JSON.stringify(a) === JSON.stringify(b);
}
