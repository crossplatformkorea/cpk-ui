import React from 'react';
import {Text, View} from 'react-native';
import {render} from '@testing-library/react-native';

import {createComponent, renderedContent} from '../../test/testUtils';

// `createComponent` wraps every component in a view, so a plain `toJSON()`
// assertion passes even when the component renders nothing.
describe('renderedContent', () => {
  it('is null when the component renders nothing', () => {
    const Empty = (): null => null;
    const json = render(createComponent(<Empty />)).toJSON();

    expect(json).toBeTruthy();
    expect(renderedContent(json)).toBeNull();
  });

  it('returns the component output without the test wrapper', () => {
    const content = renderedContent(
      render(createComponent(<View testID="content" />)).toJSON(),
    );

    expect(content).toMatchObject({type: 'View', props: {testID: 'content'}});
  });

  it('returns every root when the component renders several', () => {
    const content = renderedContent(
      render(
        createComponent(
          <>
            <Text>one</Text>
            <Text>two</Text>
          </>,
        ),
      ).toJSON(),
    );

    expect(Array.isArray(content) && content.length).toBe(2);
  });

  it('leaves output without the wrapper as it is', () => {
    const json = render(<View testID="bare" />).toJSON();

    expect(renderedContent(json)).toBe(json);
  });
});
