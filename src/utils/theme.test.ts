import {dark, light} from './colors';
import {getTheme, isEmptyObject, type CpkTheme} from './theme';

describe('getTheme', () => {
  it('falls back to the light theme when there is no theme', () => {
    expect(getTheme()).toBe(light);
    expect(getTheme(undefined)).toBe(light);
  });

  it('falls back to the light theme for an empty one, as outside a provider', () => {
    expect(getTheme({} as CpkTheme)).toBe(light);
  });

  it('returns the theme it is given', () => {
    const theme = {...dark} as CpkTheme;

    expect(getTheme(theme)).toBe(theme);
  });
});

describe('isEmptyObject', () => {
  it.each([
    [{}, true],
    [{bg: {}}, false],
    [[], false],
  ])('%p is empty: %s', (value, expected) => {
    expect(isEmptyObject(value)).toBe(expected);
  });
});
