import React from 'react';
import {Platform, StyleSheet, type TextStyle} from 'react-native';
import {render, screen} from '@testing-library/react-native';

import {
  setFontFamily,
  Typography,
  TypographyInverted,
  type TypographyProps,
} from './Typography';
import {getFontFamilies, setProviderFontFamilies} from './fontFamilies';
import {ThemeProvider} from '../../../providers/ThemeProvider';

const providerFont = {
  normal: 'Brand',
  thin: 'Brand-Thin',
  bold: 'Brand-Bold',
};

function renderText(): {body: TextStyle; heading: TextStyle} {
  render(
    <ThemeProvider>
      <>
        <Typography.Body1 testID="body">Body</Typography.Body1>
        <Typography.Heading1 testID="heading">Heading</Typography.Heading1>
      </>
    </ThemeProvider>,
  );

  return {
    body: StyleSheet.flatten(screen.getByTestId('body').props.style),
    heading: StyleSheet.flatten(screen.getByTestId('heading').props.style),
  };
}

describe('text font families', () => {
  afterEach(() => {
    setProviderFontFamilies(undefined);
    jest.restoreAllMocks();
  });

  it('uses the platform font when no font is configured', () => {
    const {body, heading} = renderText();

    expect(getFontFamilies(false)).toBeUndefined();
    expect(body.fontFamily).toBeUndefined();
    expect(heading.fontFamily).toBeUndefined();
    // The platform font still needs the weight to render headings bold.
    expect(heading.fontWeight).toBe('bold');
    expect(body.fontWeight).toBeUndefined();
  });

  it('keeps the weight on Android with the platform font', () => {
    jest.replaceProperty(Platform, 'OS', 'android');

    expect(renderText().heading.fontWeight).toBe('bold');
  });

  it('applies the provider font by weight', () => {
    setProviderFontFamilies(providerFont);

    const {body, heading} = renderText();

    expect(body.fontFamily).toBe('Brand');
    expect(heading.fontFamily).toBe('Brand-Bold');
    expect(body.fontWeight).toBeUndefined();
  });

  it('never adds a weight on top of a font file', () => {
    setProviderFontFamilies(providerFont);

    expect(renderText().heading.fontWeight).toBeUndefined();

    jest.replaceProperty(Platform, 'OS', 'android');

    expect(renderText().heading.fontWeight).toBeUndefined();
  });

  describe('$fontWeight', () => {
    /** The style of one text drawn with the given weight. */
    function styleOf(
      Component: typeof Typography.Body1,
      weight: TypographyProps['$fontWeight'],
    ): TextStyle {
      render(
        <ThemeProvider>
          <Component $fontWeight={weight} testID="text">
            Text
          </Component>
        </ThemeProvider>,
      );

      return StyleSheet.flatten(screen.getByTestId('text').props.style);
    }

    it('sets the weight of the platform font', () => {
      expect(styleOf(Typography.Body1, 'bold').fontWeight).toBe('bold');
      expect(styleOf(Typography.Body1, 'thin').fontWeight).toBe('100');
      // Over the bold a heading has by itself.
      expect(styleOf(Typography.Heading1, 'normal').fontWeight).toBe('normal');
      expect(styleOf(TypographyInverted.Body2, 'bold').fontWeight).toBe('bold');
      expect(styleOf(Typography.Body1, 'bold').fontFamily).toBeUndefined();
    });

    it('picks the file of that weight from a configured font', () => {
      setProviderFontFamilies(providerFont);

      expect(styleOf(Typography.Body1, 'bold')).toMatchObject({
        fontFamily: 'Brand-Bold',
      });
      expect(styleOf(Typography.Body1, 'thin').fontFamily).toBe('Brand-Thin');
      expect(styleOf(Typography.Heading1, 'normal').fontFamily).toBe('Brand');
      // The file is the weight. A `fontWeight` on top would thicken it.
      expect(styleOf(Typography.Body1, 'bold').fontWeight).toBeUndefined();
    });

    it('picks the file on Android too, for any font', () => {
      jest.replaceProperty(Platform, 'OS', 'android');
      setProviderFontFamilies(providerFont);

      expect(styleOf(Typography.Body1, 'bold').fontFamily).toBe('Brand-Bold');
      // A heading is bold by itself. It used to stay on the regular file of
      // a font that is not Pretendard there.
      expect(renderText().heading.fontFamily).toBe('Brand-Bold');
    });

    it('falls back to the regular file for a weight the font has no file for', () => {
      setProviderFontFamilies({normal: 'Brand'});

      expect(styleOf(Typography.Body1, 'bold').fontFamily).toBe('Brand');
    });

    it('is not passed on to the text view', () => {
      styleOf(Typography.Body1, 'bold');

      expect(screen.getByTestId('text').props).not.toHaveProperty(
        '$fontWeight',
      );
    });
  });

  // Last: setFontFamily patches Text for the rest of this file.
  it('lets setFontFamily override the provider font per weight', () => {
    setProviderFontFamilies(providerFont);
    setFontFamily({body: {normal: 'Inter'}});

    expect(getFontFamilies(false)).toEqual({
      normal: 'Inter',
      thin: 'Brand-Thin',
      bold: 'Brand-Bold',
    });
    expect(getFontFamilies(true)).toEqual(providerFont);

    setProviderFontFamilies(undefined);

    expect(getFontFamilies(false)).toEqual({normal: 'Inter'});
    expect(getFontFamilies(true)).toBeUndefined();
  });
});
