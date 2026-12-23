import React, {memo, type ReactElement} from 'react';
import {Text, useWindowDimensions} from 'react-native';
import {act, render, screen} from '@testing-library/react-native';

import {useDebouncedColorScheme} from '../hooks/useDebouncedColorScheme';
import {ThemeProvider, useTheme, type ThemeProps} from './ThemeProvider';

jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: jest.fn(),
}));

jest.mock('../hooks/useDebouncedColorScheme', () => ({
  useDebouncedColorScheme: jest.fn(() => 'light'),
}));

const setSystemScheme = (scheme: 'light' | 'dark' | null): void => {
  jest.mocked(useDebouncedColorScheme).mockReturnValue(scheme);
};

type Media = ReturnType<typeof useTheme>['media'];

function setWindow(width: number, height: number): void {
  jest
    .mocked(useWindowDimensions)
    .mockReturnValue({width, height, scale: 2, fontScale: 1});
}

function MediaProbe(): ReactElement {
  const {media, theme} = useTheme();

  return (
    <Text testID="media">
      {JSON.stringify({
        media,
        theme: {
          isPortrait: theme.isPortrait,
          isMobile: theme.isMobile,
          isTablet: theme.isTablet,
          isDesktop: theme.isDesktop,
        },
      })}
    </Text>
  );
}

function readMedia(
  width: number,
  height: number,
  responsiveDesignMode?: ThemeProps['responsiveDesignMode'],
): Media {
  setWindow(width, height);

  render(
    <ThemeProvider responsiveDesignMode={responsiveDesignMode}>
      <MediaProbe />
    </ThemeProvider>,
  );

  const {media, theme} = JSON.parse(
    screen.getByTestId('media').props.children,
  ) as {media: Media; theme: Media};

  // The theme object carries the same flags for styled components.
  expect(theme).toEqual(media);

  return media;
}

describe('ThemeProvider media flags', () => {
  describe('mobile-first (default)', () => {
    it.each([
      [390, 844, {isMobile: true, isTablet: false, isDesktop: false}],
      [766, 1024, {isMobile: true, isTablet: false, isDesktop: false}],
      [767, 1024, {isMobile: true, isTablet: true, isDesktop: false}],
      [991, 1200, {isMobile: true, isTablet: true, isDesktop: false}],
      [992, 1200, {isMobile: true, isTablet: true, isDesktop: true}],
      [1440, 900, {isMobile: true, isTablet: true, isDesktop: true}],
    ])('adds a flag at each breakpoint: %ix%i', (width, height, expected) => {
      expect(readMedia(width, height)).toMatchObject(expected);
    });
  });

  describe('desktop-first', () => {
    it.each([
      [390, 844, {isMobile: true, isTablet: false, isDesktop: true}],
      [767, 1024, {isMobile: true, isTablet: false, isDesktop: true}],
      [768, 1024, {isMobile: false, isTablet: true, isDesktop: true}],
      [992, 1200, {isMobile: false, isTablet: true, isDesktop: true}],
      [993, 1200, {isMobile: false, isTablet: false, isDesktop: true}],
    ])(
      'narrows the flags as the window shrinks: %ix%i',
      (width, height, expected) => {
        expect(readMedia(width, height, 'desktop-first')).toMatchObject(
          expected,
        );
      },
    );

    it('leaves no width between mobile and tablet', () => {
      expect(readMedia(767.5, 1024, 'desktop-first')).toMatchObject({
        isMobile: false,
        isTablet: true,
      });
    });
  });

  describe('orientation', () => {
    it.each([
      [390, 844, true],
      [844, 390, false],
      [600, 600, true],
    ])('%ix%i portrait: %s', (width, height, isPortrait) => {
      expect(readMedia(width, height).isPortrait).toBe(isPortrait);
    });
  });

  it('updates the flags when the window is resized', () => {
    expect(readMedia(390, 844).isTablet).toBe(false);

    setWindow(1024, 768);
    screen.rerender(
      <ThemeProvider>
        <MediaProbe />
      </ThemeProvider>,
    );

    const {media} = JSON.parse(screen.getByTestId('media').props.children) as {
      media: Media;
    };

    expect(media).toMatchObject({
      isPortrait: false,
      isTablet: true,
      isDesktop: true,
    });
  });
});

describe('ThemeProvider render stability', () => {
  type Reading = ReturnType<typeof useTheme>;

  const readings: Reading[] = [];

  // A component that renders only when its own inputs change, so each entry
  // in `readings` is a render the theme context caused.
  const Reader = memo(function Reader(): ReactElement {
    readings.push(useTheme());

    return <Text>reader</Text>;
  });

  const tree = (props?: ThemeProps): ReactElement => (
    <ThemeProvider {...props}>
      <Reader />
    </ThemeProvider>
  );

  const last = (): Reading => readings[readings.length - 1];

  beforeEach(() => {
    readings.length = 0;
    setWindow(390, 844);
  });

  it('does not re-render readers when the provider renders again with the same inputs', () => {
    render(tree());
    screen.rerender(tree());
    screen.rerender(tree());

    expect(readings).toHaveLength(1);
  });

  it('treats a custom theme written inline as the same theme', () => {
    render(tree({customTheme: {light: {role: {primary: '#123456'}}}}));
    screen.rerender(tree({customTheme: {light: {role: {primary: '#123456'}}}}));

    expect(readings).toHaveLength(1);
    expect(last().theme.role.primary).toBe('#123456');
  });

  it('rebuilds the theme when the custom theme changes', () => {
    render(tree({customTheme: {light: {role: {primary: '#123456'}}}}));
    screen.rerender(tree({customTheme: {light: {role: {primary: '#654321'}}}}));

    expect(readings).toHaveLength(2);
    expect(last().theme.role.primary).toBe('#654321');
  });

  it('ignores a resize that stays in the same size class and orientation', () => {
    render(tree());
    setWindow(400, 860);
    screen.rerender(tree());

    expect(readings).toHaveLength(1);
  });

  it('re-renders readers when a breakpoint is crossed', () => {
    render(tree());
    setWindow(1024, 1366);
    screen.rerender(tree());

    expect(readings).toHaveLength(2);
    expect(last().media.isDesktop).toBe(true);
    expect(last().theme.isDesktop).toBe(true);
  });

  it('keeps changeThemeType stable and toggles with it', () => {
    render(tree({initialThemeType: 'light'}));

    const {changeThemeType} = last();

    act(() => changeThemeType());

    expect(last().themeType).toBe('dark');
    expect(last().changeThemeType).toBe(changeThemeType);

    act(() => changeThemeType('light'));

    expect(last().themeType).toBe('light');
    expect(readings).toHaveLength(3);

    act(() => changeThemeType());
    act(() => changeThemeType());

    // Dark and back: two more renders, each with the matching colors.
    expect(last().themeType).toBe('light');
    expect(last().theme.bg.basic).toBe(readings[0].theme.bg.basic);
    expect(readings[3].theme.bg.basic).not.toBe(readings[0].theme.bg.basic);
    expect(readings).toHaveLength(5);
  });
});

describe('ThemeProvider theme type', () => {
  let current: ReturnType<typeof useTheme>;

  function Reader(): ReactElement {
    current = useTheme();

    return <Text>{current.themeType}</Text>;
  }

  const tree = (props?: ThemeProps): ReactElement => (
    <ThemeProvider {...props}>
      <Reader />
    </ThemeProvider>
  );

  beforeEach(() => {
    setWindow(390, 844);
    setSystemScheme('light');
  });

  it('follows the system without an initial theme', () => {
    render(tree());
    setSystemScheme('dark');
    screen.rerender(tree());

    expect(current.themeType).toBe('dark');
  });

  it('keeps the theme the user chose when the system scheme changes under an initial theme', () => {
    render(tree({initialThemeType: 'light'}));
    act(() => current.changeThemeType('dark'));
    // The first theme is fixed, so the system has no say in it.
    setSystemScheme('dark');
    screen.rerender(tree({initialThemeType: 'light'}));
    setSystemScheme('light');
    screen.rerender(tree({initialThemeType: 'light'}));

    expect(current.themeType).toBe('dark');
  });

  it('returns to the system scheme when the initial theme is taken away', () => {
    setSystemScheme('light');
    render(tree({initialThemeType: 'light'}));
    act(() => current.changeThemeType('dark'));
    screen.rerender(tree());

    expect(current.themeType).toBe('light');
  });

  it('follows a new initial theme', () => {
    render(tree({initialThemeType: 'light'}));
    screen.rerender(tree({initialThemeType: 'dark'}));

    expect(current.themeType).toBe('dark');
  });

  it('toggles to dark on the first press when the system reports no scheme', () => {
    setSystemScheme(null);
    render(tree());

    const light = current.theme.bg.basic;

    act(() => current.changeThemeType());

    expect(current.themeType).toBe('dark');
    expect(current.theme.bg.basic).not.toBe(light);
  });
});
