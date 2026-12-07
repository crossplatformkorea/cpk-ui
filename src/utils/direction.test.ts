import {I18nManager, Platform} from 'react-native';

import {inlineStart, isRTL, isRTLAt, physicalLeft} from './direction';

type WithDocument = {
  document?: {documentElement?: {dir?: string}};
  getComputedStyle?: (node: unknown) => {direction?: string};
};

describe('direction', () => {
  afterEach(() => {
    jest.restoreAllMocks();
    delete (globalThis as WithDocument).document;
    delete (globalThis as WithDocument).getComputedStyle;
  });

  describe('isRTL', () => {
    it('follows I18nManager on native', () => {
      expect(isRTL()).toBe(false);

      jest.replaceProperty(I18nManager, 'isRTL', true);

      expect(isRTL()).toBe(true);
    });

    it('reads the document direction on the web', () => {
      jest.replaceProperty(Platform, 'OS', 'web');
      // react-native-web has no I18nManager.isRTL at all.
      jest.replaceProperty(
        I18nManager,
        'isRTL',
        undefined as unknown as boolean,
      );

      expect(isRTL()).toBe(false);

      (globalThis as WithDocument).document = {documentElement: {dir: 'rtl'}};
      expect(isRTL()).toBe(true);

      (globalThis as WithDocument).document = {documentElement: {dir: 'ltr'}};
      expect(isRTL()).toBe(false);
    });
  });

  describe('isRTLAt', () => {
    const node = {};

    it('is the app direction on native, whatever the node', () => {
      expect(isRTLAt(node)).toBe(false);

      jest.replaceProperty(I18nManager, 'isRTL', true);

      expect(isRTLAt(node)).toBe(true);
      expect(isRTLAt(undefined)).toBe(true);
    });

    it('reads the computed direction of the element on the web', () => {
      jest.replaceProperty(Platform, 'OS', 'web');
      (globalThis as WithDocument).getComputedStyle = () => ({
        direction: 'rtl',
      });

      expect(isRTLAt(node)).toBe(true);

      (globalThis as WithDocument).getComputedStyle = () => ({
        direction: 'ltr',
      });
      (globalThis as WithDocument).document = {documentElement: {dir: 'rtl'}};

      // A left-to-right subtree in a right-to-left document.
      expect(isRTLAt(node)).toBe(false);
    });

    it('falls back to the document when the node cannot be read', () => {
      jest.replaceProperty(Platform, 'OS', 'web');
      (globalThis as WithDocument).document = {documentElement: {dir: 'rtl'}};

      expect(isRTLAt(undefined)).toBe(true);

      (globalThis as WithDocument).getComputedStyle = () => {
        throw new TypeError('not an element');
      };

      expect(isRTLAt(42)).toBe(true);
    });
  });

  describe('inlineStart', () => {
    it('leaves the side to React Native on native', () => {
      expect(inlineStart(12, false)).toEqual({start: 12});
      expect(inlineStart(12, true)).toEqual({start: 12});
    });

    it('names the physical side on the web', () => {
      jest.replaceProperty(Platform, 'OS', 'web');

      expect(inlineStart(12, false)).toEqual({left: 12});
      expect(inlineStart(12, true)).toEqual({right: 12});
    });
  });

  describe('physicalLeft', () => {
    it('is left in left-to-right layouts', () => {
      expect(physicalLeft(24)).toEqual({left: 24});
    });

    it('is end in right-to-left layouts, where left and right are swapped', () => {
      jest.replaceProperty(I18nManager, 'isRTL', true);

      expect(physicalLeft(24)).toEqual({end: 24});
    });

    it('is always left on the web, which does not swap', () => {
      jest.replaceProperty(Platform, 'OS', 'web');
      jest.replaceProperty(I18nManager, 'isRTL', true);

      expect(physicalLeft(24)).toEqual({left: 24});
    });
  });
});
