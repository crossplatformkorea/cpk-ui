jest.mock('react-native/Libraries/Utilities/Platform', () => {
  const platform = {
    OS: 'android',
    select: (options: Record<string, unknown>) =>
      options.android ?? options.native ?? options.default,
  };
  return {...platform, default: platform};
});

import '@testing-library/jest-native/extend-expect';

import React from 'react';
import {TextInput} from 'react-native';
import {render} from '@testing-library/react-native';

import {createComponent} from '../../../../test/testUtils';
import type {EditTextProps} from './EditText';
import {EditText} from './EditText';
import {dark, light} from '../../../utils/colors';
import type {ThemeType} from '../../../providers/ThemeProvider';

const renderInput = (
  props: EditTextProps = {},
  themeType?: ThemeType,
): ReturnType<typeof render> =>
  render(createComponent(<EditText testID="input" {...props} />, themeType));

const selectionProps = (screen: ReturnType<typeof render>): unknown => {
  const {selectionColor, cursorColor, selectionHandleColor} =
    screen.UNSAFE_getByType(TextInput).props;
  return {selectionColor, cursorColor, selectionHandleColor};
};

describe('[EditText] android selection colours', () => {
  it('Android draws the caret and handles opaque and keeps the highlight translucent', () => {
    expect(selectionProps(renderInput())).toEqual({
      selectionColor: light.role.underlay,
      cursorColor: light.text.basic,
      selectionHandleColor: light.text.basic,
    });
    expect(selectionProps(renderInput({}, 'dark'))).toEqual({
      selectionColor: dark.role.underlay,
      cursorColor: dark.text.basic,
      selectionHandleColor: dark.text.basic,
    });
  });

  it('never draws the caret with the translucent underlay tint', () => {
    for (const themeType of ['light', 'dark'] as const) {
      const theme = themeType === 'dark' ? dark : light;
      const props = renderInput({}, themeType).UNSAFE_getByType(
        TextInput,
      ).props;
      const caret = props.cursorColor ?? props.selectionColor;
      expect(caret).not.toBe(theme.role.underlay);
      expect(props.selectionHandleColor ?? props.selectionColor).not.toBe(
        theme.role.underlay,
      );
    }
  });

  it('follows the focused colour override', () => {
    expect(selectionProps(renderInput({colors: {focused: 'purple'}}))).toEqual({
      selectionColor: light.role.underlay,
      cursorColor: 'purple',
      selectionHandleColor: 'purple',
    });
  });

  it('lets textInputProps replace every selection colour', () => {
    expect(
      selectionProps(
        renderInput({
          textInputProps: {
            cursorColor: 'red',
            selectionColor: 'blue',
            selectionHandleColor: 'green',
          },
        }),
      ),
    ).toEqual({
      selectionColor: 'blue',
      cursorColor: 'red',
      selectionHandleColor: 'green',
    });
  });

  it('leaves the caret and handles to React Native when only selectionColor is overridden', () => {
    expect(
      selectionProps(renderInput({textInputProps: {selectionColor: 'blue'}})),
    ).toEqual({
      selectionColor: 'blue',
      cursorColor: undefined,
      selectionHandleColor: undefined,
    });
  });

  it('keeps a caller cursorColor next to the default highlight', () => {
    const props = renderInput({
      textInputProps: {cursorColor: 'red'},
    }).UNSAFE_getByType(TextInput).props;
    expect(props.cursorColor).toBe('red');
  });
});
