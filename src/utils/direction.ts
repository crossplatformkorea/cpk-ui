import {I18nManager, Platform} from 'react-native';

type DirectionGlobals = {
  document?: {documentElement?: {dir?: string}};
  getComputedStyle?: (node: unknown) => {direction?: string};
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
