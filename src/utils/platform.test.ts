import {Platform} from 'react-native';

import {
  getPlatformValue,
  isAndroid,
  isIOS,
  isWeb,
  safePlatformSelect,
} from './platform';

describe('[utils] platform', () => {
  const descriptor = Object.getOwnPropertyDescriptor(Platform, 'OS')!;

  const setOS = (os: string): void => {
    Object.defineProperty(Platform, 'OS', {configurable: true, get: () => os});
  };

  const breakOS = (): void => {
    Object.defineProperty(Platform, 'OS', {
      configurable: true,
      get: () => {
        throw new Error('Platform.OS is unavailable');
      },
    });
  };

  afterEach(() => {
    Object.defineProperty(Platform, 'OS', descriptor);
    jest.restoreAllMocks();
  });

  it.each([
    ['ios', {isIOS: true, isAndroid: false, isWeb: false}],
    ['android', {isIOS: false, isAndroid: true, isWeb: false}],
    ['web', {isIOS: false, isAndroid: false, isWeb: true}],
  ])('detects %s', (os, expected) => {
    setOS(os);

    expect({isIOS: isIOS(), isAndroid: isAndroid(), isWeb: isWeb()}).toEqual(
      expected,
    );
  });

  it('reports no platform when Platform.OS throws', () => {
    breakOS();

    expect(isIOS()).toBe(false);
    expect(isAndroid()).toBe(false);
    expect(isWeb()).toBe(false);
  });

  it('selects the platform value and falls back to default', () => {
    expect(safePlatformSelect({ios: 'ios', default: 'default'})).toBe('ios');
    expect(safePlatformSelect({android: 'android', default: 'default'})).toBe(
      'default',
    );
    expect(safePlatformSelect<string>({})).toBeUndefined();
  });

  it('uses default when Platform.select throws', () => {
    jest.spyOn(Platform, 'select').mockImplementation(() => {
      throw new Error('select failed');
    });

    expect(safePlatformSelect({ios: 'ios', default: 'default'})).toBe(
      'default',
    );
  });

  it('picks the web or native value, or the fallback when Platform.OS throws', () => {
    setOS('web');
    expect(getPlatformValue('web', 'native', 'fallback')).toBe('web');

    setOS('android');
    expect(getPlatformValue('web', 'native', 'fallback')).toBe('native');

    breakOS();
    expect(getPlatformValue('web', 'native', 'fallback')).toBe('fallback');
  });
});
