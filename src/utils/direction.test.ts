import {I18nManager, Platform} from 'react-native';

import {isRTL, physicalLeft} from './direction';

type WithDocument = {document?: {documentElement?: {dir?: string}}};

describe('direction', () => {
  afterEach(() => {
    jest.restoreAllMocks();
    delete (globalThis as WithDocument).document;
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
