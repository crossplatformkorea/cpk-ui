import {StyleSheet, type StyleProp, type ViewStyle} from 'react-native';

type Padding = {
  /** The padding above and below the content, added up, in points. */
  vertical: number;
  /** The padding before and after the content, added up, in points. */
  horizontal: number;
};

type Edges = {
  /** Padding above the content, in points. */
  top: number;
  /** Padding below the content, in points. */
  bottom: number;
  /** Padding on the left of the content, in points. */
  left: number;
  /** Padding on the right of the content, in points. */
  right: number;
};

// A padding that is not a number of points, such as a percentage, counts as
// none: a control is then measured too small rather than too large.
const points = (value: ViewStyle['padding']): number =>
  typeof value === 'number' ? value : 0;

/**
 * The padding a component gives a view by default, less what the caller's
 * style replaces. Put it before that style.
 *
 * React Native lets one edge win over an axis and an axis over `padding`, in
 * whatever order they are written, while an inline style on the web follows
 * the order. A default `paddingTop` would therefore survive a caller's
 * `padding` on iOS and Android and lose to it on the web. Leaving the default
 * edges of an axis out when the caller sets that axis or `padding` gives the
 * caller's style the last word everywhere. A caller's own edge replaces the
 * default one on every platform already.
 */
export function defaultPadding(
  defaults: Edges,
  style: StyleProp<ViewStyle>,
): ViewStyle {
  const flat = StyleSheet.flatten(style) ?? {};
  const setsAll = flat.padding !== undefined;

  return {
    ...(setsAll || flat.paddingVertical !== undefined
      ? null
      : {paddingTop: defaults.top, paddingBottom: defaults.bottom}),
    ...(setsAll || flat.paddingHorizontal !== undefined
      ? null
      : {paddingLeft: defaults.left, paddingRight: defaults.right}),
  };
}

/**
 * The padding a style gives a view, read as React Native reads it: an edge
 * first, then its axis, then `padding`.
 *
 * `paddingStart` and `paddingEnd` win over the physical edge they fall on,
 * and which one that is depends on the direction of the view. When a style
 * mixes the two kinds, the smaller of the two readings is returned: a
 * control is then measured too small rather than too large.
 */
export function paddingOf(style: StyleProp<ViewStyle>): Padding {
  const flat = StyleSheet.flatten(style) ?? {};
  const vertical = flat.paddingVertical ?? flat.padding;
  const horizontal = flat.paddingHorizontal ?? flat.padding;
  const {paddingStart: start, paddingEnd: end} = flat;
  const left = flat.paddingLeft ?? horizontal;
  const right = flat.paddingRight ?? horizontal;

  return {
    vertical:
      points(flat.paddingTop ?? vertical) +
      points(flat.paddingBottom ?? vertical),
    horizontal: Math.min(
      points(start ?? left) + points(end ?? right),
      points(start ?? right) + points(end ?? left),
    ),
  };
}

// The most two sides can take: a logical edge wins over the physical edge it
// falls on, and which one that is depends on the direction of the view.
const widest = (
  start: ViewStyle['padding'],
  end: ViewStyle['padding'],
  left: ViewStyle['padding'],
  right: ViewStyle['padding'],
): number =>
  Math.max(
    points(start ?? left) + points(end ?? right),
    points(start ?? right) + points(end ?? left),
  );

/**
 * The most the padding and the borders of a style take from the width of a
 * view, for fitting something inside it. Where the style mixes logical and
 * physical edges, the larger of the two readings is returned: what is fitted
 * is then too small rather than too large.
 */
export function horizontalInset(style: StyleProp<ViewStyle>): number {
  const flat = StyleSheet.flatten(style) ?? {};
  const padding = flat.paddingHorizontal ?? flat.padding;

  return (
    widest(
      flat.paddingStart,
      flat.paddingEnd,
      flat.paddingLeft ?? padding,
      flat.paddingRight ?? padding,
    ) +
    widest(
      flat.borderStartWidth,
      flat.borderEndWidth,
      flat.borderLeftWidth ?? flat.borderWidth,
      flat.borderRightWidth ?? flat.borderWidth,
    )
  );
}
