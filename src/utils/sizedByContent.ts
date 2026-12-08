import type {ViewStyle} from 'react-native';

/** A label with less room than this, in points, shows no letter. */
export const MIN_LABEL_WIDTH = 4;

/**
 * For the parts of a control that share its width equally with `flex: 1`,
 * which starts every part from nothing. Where the control is only as wide as
 * its content, as in a parent that centers it, iOS and Android then leave a
 * part its padding and no room for its label. A control that measures a part
 * that narrow adds this style to all of them: each is then as wide as its
 * content, which is what the web draws there.
 *
 * `flex: 0` first: while `flex` is above 0, React Native starts a view from
 * nothing whatever its `flexBasis` says.
 */
export const SIZED_BY_CONTENT: ViewStyle = {
  flex: 0,
  flexBasis: 'auto',
  flexGrow: 1,
  flexShrink: 1,
};
