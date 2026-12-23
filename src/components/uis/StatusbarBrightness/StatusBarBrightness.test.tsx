import React, {type ReactElement} from 'react';
import {StatusBar, View} from 'react-native';
import type {RenderAPI} from '@testing-library/react-native';
import {render} from '@testing-library/react-native';

import {createComponent, renderedContent} from '../../../../test/testUtils';
import StatusBarBrightness from './StatusBarBrightness';
import {ThemeProvider} from '../../../providers/ThemeProvider';

// The system reports no color scheme, as before the first reading.
jest.mock('../../../hooks/useDebouncedColorScheme', () => ({
  useDebouncedColorScheme: () => null,
}));

let testingLib: RenderAPI;

const Component = (): ReactElement =>
  createComponent(
    <View>
      <StatusBarBrightness />
    </View>,
  );

describe('[StatusBarBrightness]', () => {
  it('should render without crashing', () => {
    testingLib = render(Component());

    const json = testingLib.toJSON();

    expect(renderedContent(json)).toBeTruthy();
  });

  it('should render [dark] mode', () => {
    testingLib = render(
      <ThemeProvider initialThemeType="dark">
        <View>
          <StatusBarBrightness />
        </View>
      </ThemeProvider>,
    );

    const json = testingLib.toJSON();

    expect(renderedContent(json)).toBeTruthy();
  });

  it.each([
    ['dark', 'light-content'],
    ['light', 'dark-content'],
    // Without a system setting the theme is the light one.
    [null, 'dark-content'],
  ] as const)('draws readable icons on the %s theme', (themeType, barStyle) => {
    testingLib = render(
      <ThemeProvider initialThemeType={themeType ?? undefined}>
        <StatusBarBrightness />
      </ThemeProvider>,
    );

    expect(testingLib.UNSAFE_getByType(StatusBar).props.barStyle).toBe(
      barStyle,
    );
  });
});
