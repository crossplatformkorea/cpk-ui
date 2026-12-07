/**
 * A key event from either renderer. The web hands `onKeyDown` a DOM
 * `KeyboardEvent`, with `key` at the top. React Native 0.88 types the same
 * prop with the key on `nativeEvent`. Handlers that take this type, and read
 * the key with `keyOf`, accept both.
 */
export type KeyEventLike = {
  key?: string;
  nativeEvent?: {key?: string};
  preventDefault?: () => void;
  /** The focused element on the web, for reading its writing direction. */
  currentTarget?: unknown;
};

export function keyOf(event: KeyEventLike): string | undefined {
  return event.key ?? event.nativeEvent?.key;
}
