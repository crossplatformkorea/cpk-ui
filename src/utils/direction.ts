import {
  I18nManager,
  Platform,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

type DirectionGlobals = {
  document?: {documentElement?: {dir?: string}};
  getComputedStyle?: (node: unknown) => {direction?: string};
  MutationObserver?: new (callback: () => void) => {
    disconnect: () => void;
    observe: (
      target: unknown,
      options: {attributeFilter: string[]; subtree: boolean},
    ) => void;
  };
};

/**
 * Whether the layout runs right to left. react-native-web has no
 * `I18nManager.isRTL`, so the web reads the document's direction.
 */
export function isRTL(): boolean {
  if (Platform.OS === 'web') {
    const {document} = globalThis as DirectionGlobals;

    return document?.documentElement?.dir === 'rtl';
  }

  return !!I18nManager.isRTL;
}

/**
 * Whether the layout runs right to left at one element. On the web a subtree
 * can have its own direction, so this reads the element's computed style;
 * `node` is the DOM node an event or a layout callback hands over. Native has
 * one direction for the whole app.
 */
export function isRTLAt(node: unknown): boolean {
  if (Platform.OS === 'web' && node) {
    const {getComputedStyle} = globalThis as DirectionGlobals;

    try {
      const direction = getComputedStyle?.(node).direction;

      if (direction) {
        return direction === 'rtl';
      }
    } catch {
      // Not an element: fall back to the document.
    }
  }

  return isRTL();
}

/**
 * A style that puts an absolutely positioned view `value` points from the
 * left edge of its parent, whatever the layout direction.
 *
 * In right-to-left layouts React Native swaps `left` and `right`, so a
 * measured, physical offset would land on the wrong side. `end` is the left
 * edge there. The web does not swap, so it always takes `left`.
 */
export function physicalLeft(value: number): {left: number} | {end: number} {
  return Platform.OS !== 'web' && I18nManager.isRTL
    ? {end: value}
    : {left: value};
}

/**
 * A style that puts an absolutely positioned view `value` points from the
 * edge where its parent's content starts: the left edge, or the right one in
 * right-to-left layouts.
 *
 * Native resolves `start` itself. react-native-web resolves it from its own
 * locale context, which can disagree with the direction the browser lays the
 * element out in, so the web gets a physical side for the direction it is
 * told.
 */
export function inlineStart(
  value: number,
  rtl: boolean,
): {start: number} | {left: number} | {right: number} {
  if (Platform.OS !== 'web') {
    return {start: value};
  }

  return rtl ? {right: value} : {left: value};
}

/** As `inlineStart`, from the edge where the parent's content ends. */
export function inlineEnd(
  value: number,
  rtl: boolean,
): {end: number} | {left: number} | {right: number} {
  if (Platform.OS !== 'web') {
    return {end: value};
  }

  return rtl ? {left: value} : {right: value};
}

/**
 * Padding on the side where content starts and the side where it ends. Native
 * resolves `paddingStart` and `paddingEnd` itself; on the web they are
 * resolved from react-native-web's locale context, which can disagree with
 * the direction the browser lays the element out in, so the web gets the
 * physical sides for the direction it is told.
 */
export function paddingInline(
  {end, start}: {end?: number; start?: number},
  rtl: boolean,
):
  | {paddingEnd?: number; paddingStart?: number}
  | {
      paddingLeft?: number;
      paddingRight?: number;
    } {
  if (Platform.OS !== 'web') {
    return {paddingEnd: end, paddingStart: start};
  }

  return rtl
    ? {paddingLeft: end, paddingRight: start}
    : {paddingLeft: start, paddingRight: end};
}

/**
 * Margins for the left and the right side of a left-to-right layout. Native
 * swaps them in a right-to-left layout; the web does not, so they are swapped
 * here for the direction it is told. A physical side a caller sets over them
 * still replaces them, which it does not with `marginStart` and `marginEnd`.
 */
export function mirroredMargins(
  {left, right}: {left?: number; right?: number},
  rtl: boolean,
): {marginLeft?: number; marginRight?: number} {
  const [marginLeft, marginRight] =
    Platform.OS === 'web' && rtl ? [right, left] : [left, right];

  // A side without a margin is left out: set to 0, it would win over the
  // `margin` or `marginHorizontal` of a caller.
  return {
    ...(marginLeft === undefined ? null : {marginLeft}),
    ...(marginRight === undefined ? null : {marginRight}),
  };
}

const LOGICAL_SIDES = [
  ['start', 'right'],
  ['end', 'left'],
  ['paddingStart', 'paddingRight'],
  ['paddingEnd', 'paddingLeft'],
] as const;

/**
 * A style whose `start`, `end`, `paddingStart` and `paddingEnd` follow the
 * direction it is told, in the defaults and in what a caller sets over them.
 *
 * Only a right-to-left layout on the web needs a change: native resolves these
 * sides itself, and react-native-web takes them as left to right.
 */
export function mirroredSides(
  style: StyleProp<ViewStyle>,
  rtl: boolean,
): StyleProp<ViewStyle> {
  if (Platform.OS !== 'web' || !rtl) return style;

  const mirrored: Record<string, unknown> = {...StyleSheet.flatten(style)};

  for (const [logical, physical] of LOGICAL_SIDES) {
    if (mirrored[logical] === undefined) continue;

    // A physical side wins over a logical one, as it does elsewhere.
    mirrored[physical] ??= mirrored[logical];
    delete mirrored[logical];
  }

  return mirrored as ViewStyle;
}

const directionListeners = new Set<() => void>();
let directionObserver: {disconnect: () => void} | undefined;

/**
 * Calls `listener` when a `dir` attribute changes anywhere in the document,
 * which can turn a mounted element around without a new layout. Native has
 * no such change while the app runs, so nothing is called there. Returns the
 * function that stops it.
 */
export function subscribeToDirectionChanges(listener: () => void): () => void {
  const {MutationObserver, document} = globalThis as DirectionGlobals;

  if (Platform.OS !== 'web' || !MutationObserver || !document) {
    return () => {};
  }

  directionListeners.add(listener);

  if (!directionObserver && document.documentElement) {
    const observer = new MutationObserver(() => {
      directionListeners.forEach((notify) => notify());
    });

    observer.observe(document.documentElement, {
      attributeFilter: ['dir'],
      subtree: true,
    });
    directionObserver = observer;
  }

  return () => {
    directionListeners.delete(listener);

    if (directionListeners.size === 0) {
      directionObserver?.disconnect();
      directionObserver = undefined;
    }
  };
}
