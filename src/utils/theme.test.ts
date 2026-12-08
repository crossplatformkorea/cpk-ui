import {dark, light} from './colors';
import {getTheme, isEmptyObject, onSurfaceColor, type CpkTheme} from './theme';

describe('getTheme', () => {
  it('falls back to the light theme when there is no theme', () => {
    expect(getTheme()).toBe(light);
    expect(getTheme(undefined)).toBe(light);
  });

  it('falls back to the light theme for an empty one', () => {
    expect(getTheme({})).toBe(light);
  });

  it('falls back to the light theme for the one kstyled supplies outside a provider', () => {
    expect(
      getTheme({colors: {}, space: {}, radii: {}, fontSizes: {}, fonts: {}}),
    ).toBe(light);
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

describe('onSurfaceColor', () => {
  it('uses the fill itself while it can be made out against the page', () => {
    expect(onSurfaceColor(light, 'primary')).toBe(light.button.primary.bg);
    expect(onSurfaceColor(light, 'danger')).toBe(light.button.danger.bg);
    expect(onSurfaceColor(light, 'info')).toBe(light.button.info.bg);
    expect(onSurfaceColor(light, 'secondary')).toBe(light.button.secondary.bg);
  });

  it('gives way to the role color for the light fills that carry black text', () => {
    expect(light.button.success.text).toBe('#000000');
    expect(light.button.warning.text).toBe('#000000');
    expect(onSurfaceColor(light, 'success')).toBe(light.role.success);
    expect(onSurfaceColor(light, 'warning')).toBe(light.role.warning);
  });

  it('keeps every dark fill, which all stand out on the dark page', () => {
    for (const name of ['primary', 'success', 'warning', 'danger'] as const) {
      expect(onSurfaceColor(dark, name)).toBe(dark.button[name].bg);
    }
  });

  it('follows a custom fill that is readable, and leaves an unreadable one', () => {
    const custom = (bg: string): typeof light => ({
      ...light,
      button: {...light.button, primary: {bg, text: '#FFFFFF'}},
    });

    expect(onSurfaceColor(custom('#9C27B0'), 'primary')).toBe('#9C27B0');
    expect(onSurfaceColor(custom('#FFF7AE'), 'primary')).toBe(
      light.role.primary,
    );
  });

  it('keeps a fill it cannot measure, and one whose name has no role', () => {
    const named = {
      ...light,
      button: {...light.button, success: {bg: 'limegreen', text: '#000000'}},
    };

    expect(onSurfaceColor(named, 'success')).toBe('limegreen');
    expect(onSurfaceColor(light, 'light')).toBe(light.button.light.bg);
  });
});
