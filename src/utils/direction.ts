import {I18nManager, Platform} from 'react-native';

/**
 * Whether the layout runs right to left. react-native-web has no
 * `I18nManager.isRTL`, so the web reads the document's direction.
 */
export function isRTL(): boolean {
  if (Platform.OS === 'web') {
    const {document} = globalThis as {
      document?: {documentElement?: {dir?: string}};
    };

    return document?.documentElement?.dir === 'rtl';
  }

  return !!I18nManager.isRTL;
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
