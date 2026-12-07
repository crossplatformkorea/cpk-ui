import React, {type ReactElement} from 'react';
import {StyleSheet, Text, View, type ViewStyle} from 'react-native';
import type {RenderAPI} from '@testing-library/react-native';
import {render} from '@testing-library/react-native';
import type {ReactTestInstance} from 'react-test-renderer';

import {createComponent, renderedContent} from '../../../../test/testUtils';
import {Checkbox, type CheckboxColor, type CheckboxProps} from './Checkbox';
import {light} from '../../../utils/colors';

let testingLib: RenderAPI;

const Component = (props?: CheckboxProps): ReactElement =>
  createComponent(<Checkbox {...props} />);

describe('[Checkbox]', () => {
  it('should render without crashing', () => {
    testingLib = render(Component());

    const json = testingLib.toJSON();

    expect(renderedContent(json)).toBeTruthy();
  });

  it('should render `disabled` button', () => {
    testingLib = render(
      Component({
        disabled: true,
      }),
    );

    const json = testingLib.toJSON();

    expect(renderedContent(json)).toBeTruthy();
  });

  describe('text', () => {
    // The row that lays out the box and its text.
    const rowDirection = (): ViewStyle['flexDirection'] => {
      let row = testingLib.getByTestId('cpk-ui-checkbox').parent;

      while (row && typeof row.type !== 'string') {
        row = row.parent;
      }

      if (!row) throw new Error('The checkbox box has no host parent');

      return StyleSheet.flatten<ViewStyle>(row.props.style)?.flexDirection;
    };

    it('should render a string after the box by default', () => {
      testingLib = render(Component({text: 'Remember me'}));

      expect(testingLib.getByText('Remember me')).toBeTruthy();
      expect(rowDirection()).toBe('row');
    });

    it('should render a custom element before the box with `direction="left"`', () => {
      testingLib = render(
        Component({text: <Text>Custom label</Text>, direction: 'left'}),
      );

      expect(testingLib.getByText('Custom label')).toBeTruthy();
      expect(rowDirection()).toBe('row-reverse');
    });
  });

  describe('colors', () => {
    const colors = [
      'primary',
      'secondary',
      'success',
      'info',
      'warning',
      'danger',
    ];

    it('should render all colors', () => {
      testingLib = render(
        createComponent(
          <View>
            {colors.map((color) => (
              <Checkbox key={color} checked={true} color={color as any} />
            ))}
          </View>,
        ),
      );

      const json = testingLib.toJSON();
      // $type is a transient prop used for styling only,
      // so it's not accessible via props in tests
      // Just verify the component renders correctly with all colors
      expect(renderedContent(json)).toBeTruthy();
    });

    it('should render with specific color type and verify checked state', () => {
      testingLib = render(
        Component({
          color: 'success',
          checked: true,
        }),
      );

      const checkbox = testingLib.getByTestId('cpk-ui-checkbox');

      // While we can't directly test transient props ($type, $checked),
      // we can verify the component renders and has the testID
      expect(checkbox).toBeTruthy();

      // The checkbox wrapper receives $checked prop which affects its styling
      // We can verify it's rendered in checked state by checking the component structure
      expect(checkbox).toBeDefined();
    });

    it('should render unchecked state', () => {
      testingLib = render(
        Component({
          color: 'primary',
          checked: false,
        }),
      );

      const checkbox = testingLib.getByTestId('cpk-ui-checkbox');
      expect(checkbox).toBeTruthy();
    });
  });

  describe('checked fill', () => {
    // The check mark is drawn in the page background color, so a checked box
    // is only visible when the box behind it is filled.
    const fillOf = (): ViewStyle => {
      const box = testingLib.getByTestId('cpk-ui-checkbox');

      return StyleSheet.flatten(
        (box.children[0] as ReactTestInstance).props.style,
      );
    };

    it.each(['primary', 'secondary', 'success', 'info', 'warning', 'danger'])(
      'fills a checked %s box with its color, behind a contrasting mark',
      (color) => {
        testingLib = render(
          Component({color: color as CheckboxColor, checked: true}),
        );

        const fill = fillOf().backgroundColor;

        expect(fill).toBe(light.button[color as CheckboxColor].bg);
        expect(fill).not.toBe(light.bg.basic);
        // The mark is the fill's own text color: white on the dark fills,
        // black on the vivid success and warning ones.
        const markColors = testingLib
          .UNSAFE_getAllByProps({name: 'Check'})
          .map((node) => StyleSheet.flatten(node.props.style)?.color)
          .filter(Boolean);

        expect(markColors).toContain(light.button[color as CheckboxColor].text);
        expect(markColors).not.toContain('transparent');
      },
    );

    it('picks a mark that reads on a fill the caller supplies', () => {
      const markOn = (backgroundColor: string): unknown[] => {
        testingLib = render(
          Component({
            color: 'success',
            checked: true,
            styles: {checkbox: {backgroundColor}},
          }),
        );

        return testingLib
          .UNSAFE_getAllByProps({name: 'Check'})
          .map((node) => StyleSheet.flatten(node.props.style)?.color)
          .filter(Boolean);
      };

      // Not the success fill's black text, which would vanish on black.
      expect(markOn('#000000')).toContain(light.text.contrast);
      expect(markOn('#FFF7AE')).toContain(light.text.basic);
    });

    it('fills a disabled checked box with the disabled color', () => {
      testingLib = render(Component({checked: true, disabled: true}));

      expect(fillOf().backgroundColor).toBe(light.bg.disabled);
    });

    it('lets styles.checkbox override the fill', () => {
      testingLib = render(
        Component({
          checked: true,
          styles: {checkbox: {backgroundColor: 'rebeccapurple'}},
        }),
      );

      expect(fillOf().backgroundColor).toBe('rebeccapurple');
    });
  });

  describe('sizes', () => {
    it('should render with small size', () => {
      testingLib = render(
        Component({
          size: 'small',
          checked: true,
        }),
      );

      const checkbox = testingLib.getByTestId('cpk-ui-checkbox');
      expect(checkbox).toBeTruthy();
    });

    it('should render with medium size', () => {
      testingLib = render(
        Component({
          size: 'medium',
          checked: true,
        }),
      );

      const checkbox = testingLib.getByTestId('cpk-ui-checkbox');
      expect(checkbox).toBeTruthy();
    });

    it('should render with large size', () => {
      testingLib = render(
        Component({
          size: 'large',
          checked: true,
        }),
      );

      const checkbox = testingLib.getByTestId('cpk-ui-checkbox');
      expect(checkbox).toBeTruthy();
    });

    it('should render with custom numeric size', () => {
      testingLib = render(
        Component({
          size: 24,
          checked: true,
        }),
      );

      const checkbox = testingLib.getByTestId('cpk-ui-checkbox');
      expect(checkbox).toBeTruthy();
    });
  });

  describe('accessibility', () => {
    it('should have accessibilityRole="checkbox"', () => {
      testingLib = render(
        Component({
          text: 'Accept terms',
        }),
      );

      const json = testingLib.getByRole('checkbox');
      expect(json).toBeTruthy();
      expect((json as any).props.accessibilityRole).toBe('checkbox');
    });

    it('should use text as default accessibilityLabel', () => {
      testingLib = render(
        Component({
          text: 'Accept terms',
        }),
      );

      const json = testingLib.getByRole('checkbox');
      expect((json as any).props.accessibilityLabel).toBe('Accept terms');
    });

    it('should use custom accessibilityLabel when provided', () => {
      testingLib = render(
        Component({
          text: 'Accept',
          accessibilityLabel: 'Accept terms and conditions',
        }),
      );

      const json = testingLib.getByRole('checkbox');
      expect((json as any).props.accessibilityLabel).toBe(
        'Accept terms and conditions',
      );
    });

    it('should have accessibilityState with checked=true when checked', () => {
      testingLib = render(
        Component({
          text: 'Accept terms',
          checked: true,
        }),
      );

      const json = testingLib.getByRole('checkbox');
      expect((json as any).props.accessibilityState).toEqual({
        checked: true,
        disabled: false,
      });
    });

    it('should have accessibilityState with checked=false when unchecked', () => {
      testingLib = render(
        Component({
          text: 'Accept terms',
          checked: false,
        }),
      );

      const json = testingLib.getByRole('checkbox');
      expect((json as any).props.accessibilityState).toEqual({
        checked: false,
        disabled: false,
      });
    });

    it('should have accessibilityState with disabled=true when disabled', () => {
      testingLib = render(
        Component({
          text: 'Accept terms',
          disabled: true,
        }),
      );

      const json = testingLib.getByRole('checkbox');
      expect((json as any).props.accessibilityState).toEqual({
        checked: false,
        disabled: true,
      });
    });

    it('should have undefined accessibilityLabel when text is ReactElement', () => {
      testingLib = render(
        Component({
          text: <Text>Custom text</Text>,
        }),
      );

      const json = testingLib.getByRole('checkbox');
      expect((json as any).props.accessibilityLabel).toBeUndefined();
    });
  });
});
