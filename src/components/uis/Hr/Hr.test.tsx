import React, {type ReactElement} from 'react';
import {View} from 'react-native';
import type {RenderAPI} from '@testing-library/react-native';
import {render} from '@testing-library/react-native';

import {createComponent, renderedContent} from '../../../../test/testUtils';
import {dark, light} from '../../../utils/colors';
import {Hr} from './Hr';

let testingLib: RenderAPI;

const Component = (): ReactElement =>
  createComponent(
    <View>
      <Hr />
    </View>,
  );

describe('[Hr]', () => {
  it('should render without crashing', () => {
    testingLib = render(Component());

    const json = testingLib.toJSON();

    expect(renderedContent(json)).toBeTruthy();
  });

  it.each([
    ['light', light],
    ['dark', dark],
  ] as const)('is drawn in the border color of the %s theme', (type, theme) => {
    testingLib = render(createComponent(<Hr testID="hr" />, type));

    expect(testingLib.getByTestId('hr')).toHaveStyle({
      backgroundColor: theme.role.border,
    });
  });
});
