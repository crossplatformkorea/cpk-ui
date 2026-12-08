import {
  StyleSheet,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';

const GROWS: ViewStyle = {flexGrow: 1, flexShrink: 1};

/**
 * What `flex: 1` does, for a view that should start from its own width: it
 * takes the room that is left and gives room up. `flex: 1` itself starts
 * from no width, so a view that nothing stretches gets none on iOS and
 * Android.
 *
 * A caller's `flex` has to win over this default. React Native lets an
 * explicit `flexGrow` win over `flex` wherever the two are written, so the
 * default is left out when the caller's style sets `flex`. Put the result
 * before that style.
 */
export function growFromContent(
  style: StyleProp<ViewStyle | TextStyle>,
): ViewStyle | undefined {
  return StyleSheet.flatten(style)?.flex === undefined ? GROWS : undefined;
}
