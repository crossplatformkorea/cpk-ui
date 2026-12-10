import {I18nManager, Platform} from 'react-native';

import {
  inlineStart,
  isRTL,
  isRTLAt,
  paddingInline,
  physicalLeft,
  subscribeToDirectionChanges,
} from './direction';

type WithDocument = {
  document?: {documentElement?: {dir?: string}};
  getComputedStyle?: (node: unknown) => {direction?: string};
  MutationObserver?: unknown;
};

describe('direction', () => {
  afterEach(() => {
    jest.restoreAllMocks();
    delete (globalThis as WithDocument).document;
    delete (globalThis as WithDocument).getComputedStyle;
    delete (globalThis as WithDocument).MutationObserver;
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

  describe('paddingInline', () => {
    it('is logical on native, which resolves it itself', () => {
      expect(paddingInline({start: 4, end: 8}, true)).toEqual({
        paddingEnd: 8,
        paddingStart: 4,
      });
    });

    it('names the physical sides on the web', () => {
      jest.replaceProperty(Platform, 'OS', 'web');

      expect(paddingInline({start: 4, end: 8}, false)).toEqual({
        paddingLeft: 4,
        paddingRight: 8,
      });
      expect(paddingInline({start: 4, end: 8}, true)).toEqual({
        paddingLeft: 8,
        paddingRight: 4,
      });
    });
  });

  describe('subscribeToDirectionChanges', () => {
    const observers: {
      callback: () => void;
      disconnected: boolean;
      options?: unknown;
    }[] = [];

    beforeEach(() => {
      observers.length = 0;
      (globalThis as WithDocument).MutationObserver = class {
        record: (typeof observers)[number];
        constructor(callback: () => void) {
          this.record = {callback, disconnected: false};
          observers.push(this.record);
        }
        observe(_target: unknown, options: unknown): void {
          this.record.options = options;
        }
        disconnect(): void {
          this.record.disconnected = true;
        }
      };
    });

    it('calls nothing on native, where the direction is fixed', () => {
      (globalThis as WithDocument).document = {documentElement: {}};
      const listener = jest.fn();

      subscribeToDirectionChanges(listener)();

      expect(observers).toHaveLength(0);
    });

    it('does nothing on the web without a document', () => {
      jest.replaceProperty(Platform, 'OS', 'web');

      subscribeToDirectionChanges(jest.fn())();

      expect(observers).toHaveLength(0);
    });

    it('shares one observer of `dir` and stops it with the last listener', () => {
      jest.replaceProperty(Platform, 'OS', 'web');
      (globalThis as WithDocument).document = {documentElement: {}};
      const first = jest.fn();
      const second = jest.fn();

      const stopFirst = subscribeToDirectionChanges(first);
      const stopSecond = subscribeToDirectionChanges(second);

      expect(observers).toHaveLength(1);
      expect(observers[0].options).toEqual({
        attributeFilter: ['dir'],
        subtree: true,
      });

      observers[0].callback();

      expect(first).toHaveBeenCalledTimes(1);
      expect(second).toHaveBeenCalledTimes(1);

      stopFirst();
      observers[0].callback();

      expect(first).toHaveBeenCalledTimes(1);
      expect(second).toHaveBeenCalledTimes(2);
      expect(observers[0].disconnected).toBe(false);

      stopSecond();

      expect(observers[0].disconnected).toBe(true);
    });
  });
});
