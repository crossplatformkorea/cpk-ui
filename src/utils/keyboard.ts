/**
 * A key event from either renderer. The web hands `onKeyDown` a DOM
 * `KeyboardEvent`, with `key` at the top. React Native 0.88 types the same
 * prop with the key on `nativeEvent`. Handlers that take this type, and read
 * the key with `keyOf`, accept both.
 */
export type KeyEventLike = {
  key?: string;
  nativeEvent?: {key?: string};
  /** Whether the key is held down and this event repeats it. Web only. */
  repeat?: boolean;
  preventDefault?: () => void;
  /** The focused element on the web, for reading its writing direction. */
  currentTarget?: unknown;
};

export function keyOf(event: KeyEventLike): string | undefined {
  return event.key ?? event.nativeEvent?.key;
}

/**
 * Props that let the Space key press a control on the web.
 *
 * react-native-web presses an element on Enter, but on Space only when its
 * role is `button`. A checkbox, a radio, a switch and a menu item are pressed
 * with Space too, so they spread these props. Native gets none: its
 * accessibility services press the control themselves.
 *
 * Spread them on a `Pressable`. A `TouchableOpacity` or `TouchableHighlight`
 * of react-native-web replaces `onKeyDown` with its own handler, and the
 * Space key would do nothing.
 *
 * @param isWeb Whether the app runs on the web.
 * @param onPress What a press does. Nothing is added without it.
 */
export function pressOnSpace(
  isWeb: boolean,
  onPress: (() => void) | undefined,
): {onKeyDown?: (event: KeyEventLike) => void} {
  if (!isWeb || !onPress) return {};

  return {
    onKeyDown: (event) => {
      if (keyOf(event) !== ' ') return;

      // Space scrolls the page unless the control takes it.
      event.preventDefault?.();

      // A key that is held down sends more events. The first one is the press.
      if (!event.repeat) onPress();
    },
  };
}
