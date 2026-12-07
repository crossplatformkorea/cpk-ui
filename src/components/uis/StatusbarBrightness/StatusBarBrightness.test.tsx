import React, {type ReactElement} from 'react';
import {View} from 'react-native';
import type {RenderAPI} from '@testing-library/react-native';
import {render} from '@testing-library/react-native';

import {createComponent, renderedContent} from '../../../../test/testUtils';
import StatusBarBrightness from './StatusBarBrightness';
import {ThemeProvider} from '../../../providers/ThemeProvider';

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
});
