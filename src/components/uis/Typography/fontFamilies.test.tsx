import React from 'react';
import {Platform, StyleSheet, type TextStyle} from 'react-native';
import {render, screen} from '@testing-library/react-native';

import {setFontFamily, Typography} from './Typography';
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
