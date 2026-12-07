import React, {type ReactElement} from 'react';
import {Text, useWindowDimensions} from 'react-native';
import {render, screen} from '@testing-library/react-native';

import {ThemeProvider, useTheme, type ThemeProps} from './ThemeProvider';

jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: jest.fn(),
}));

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
