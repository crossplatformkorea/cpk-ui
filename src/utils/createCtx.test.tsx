import React, {type ReactElement} from 'react';
import {Text} from 'react-native';
import {render, screen} from '@testing-library/react-native';

import createCtx from './createCtx';

const [useValue, Provider] = createCtx<{name: string}>();

function Reader(): ReactElement {
  return <Text>{useValue().name}</Text>;
}

describe('createCtx', () => {
  it('reads the value of the provider above', () => {
    render(
      <Provider value={{name: 'inside'}}>
        <Reader />
      </Provider>,
    );

    expect(screen.getByText('inside')).toBeTruthy();
  });

  it('throws when there is no provider above', () => {
    // React logs the error it rethrows.
    jest.spyOn(console, 'error').mockImplementation(() => undefined);

    expect(() => render(<Reader />)).toThrow(
      'useTheme must be inside a ThemeProvider',
    );
  });
});
