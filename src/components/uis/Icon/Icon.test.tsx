import React, {type ReactElement} from 'react';
import type {RenderAPI} from '@testing-library/react-native';
import {render} from '@testing-library/react-native';
import {createComponent, renderedContent} from '../../../../test/testUtils';
import {Icon} from './Icon';

let testingLib: RenderAPI;

const Component = (): ReactElement => createComponent(<Icon name="Person" />);

describe('[Icon]', () => {
  it('should render without crashing', () => {
    testingLib = render(Component());

    const json = testingLib.toJSON();

    expect(renderedContent(json)).toBeTruthy();
  });

  describe('accessibility', () => {
    it('is an image with the given name', () => {
      testingLib = render(
        createComponent(
          <Icon accessibilityLabel="Verified" name="SealCheck" />,
        ),
      );

      const icon = testingLib.getByRole('image', {name: 'Verified'});

      expect(icon.props.accessible).toBe(true);
    });

    it('adds no role and no name without a label', () => {
      testingLib = render(
        createComponent(<Icon name="SealCheck" testID="seal" />),
      );

      const icon = testingLib.getByTestId('seal');

      expect(icon.props.accessible).toBeUndefined();
      expect(icon.props.accessibilityRole).toBeUndefined();
      expect(icon.props.accessibilityLabel).toBeUndefined();
    });
  });

  it('passes testID and a text style to the glyph', () => {
    testingLib = render(
      createComponent(
        <Icon
          name="Person"
          style={{marginRight: 4, textAlign: 'center'}}
          testID="person-icon"
        />,
      ),
    );

    expect(testingLib.getByTestId('person-icon')).toHaveStyle({
      marginRight: 4,
      textAlign: 'center',
    });
  });

  describe('sizes', () => {
    it('should render with small size preset', () => {
      testingLib = render(createComponent(<Icon name="Person" size="small" />));

      const json = testingLib.toJSON();
      expect(renderedContent(json)).toBeTruthy();
    });

    it('should render with medium size preset', () => {
      testingLib = render(
        createComponent(<Icon name="Person" size="medium" />),
      );

      const json = testingLib.toJSON();
      expect(renderedContent(json)).toBeTruthy();
    });

    it('should render with large size preset', () => {
      testingLib = render(createComponent(<Icon name="Person" size="large" />));

      const json = testingLib.toJSON();
      expect(renderedContent(json)).toBeTruthy();
    });

    it('should render with custom numeric size', () => {
      testingLib = render(createComponent(<Icon name="Person" size={32} />));

      const json = testingLib.toJSON();
      expect(renderedContent(json)).toBeTruthy();
    });
  });
});
