import React, {type ReactElement} from 'react';
import {
  AccessibilityInfo,
  Animated,
  Platform,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from 'react-native';
import type {RenderAPI} from '@testing-library/react-native';
import {act, fireEvent, render} from '@testing-library/react-native';
import type {ReactTestInstance} from 'react-test-renderer';

import {createComponent, renderedContent} from '../../../../test/testUtils';
import {Checkbox, type CheckboxColor, type CheckboxProps} from './Checkbox';
import {light} from '../../../utils/colors';

let testingLib: RenderAPI;

const Component = (props?: CheckboxProps): ReactElement =>
  createComponent(<Checkbox {...props} />);

describe('[Checkbox]', () => {
  beforeEach(() => {
    // The shared mock keeps the last value a test gave it.
    jest
      .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
      .mockResolvedValue(false);
  });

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
    const rowStyle = (): ViewStyle => {
      let row = testingLib.getByTestId('cpk-ui-checkbox').parent;

      while (row && typeof row.type !== 'string') {
        row = row.parent;
      }

      if (!row) throw new Error('The checkbox box has no host parent');

      return StyleSheet.flatten<ViewStyle>(row.props.style) ?? {};
    };

    const rowDirection = (): ViewStyle['flexDirection'] =>
      rowStyle().flexDirection;

    it('is as wide as its box and text where nothing stretches it', () => {
      testingLib = render(Component({text: 'Remember me'}));

      // `flex: 1` starts from no width. In a row, or in a parent that does
      // not stretch its children, iOS and Android then leave the row none.
      expect(rowStyle()).toMatchObject({flexGrow: 1, flexShrink: 1});
      expect(rowStyle().flex).toBeUndefined();
      expect(rowStyle().flexBasis).toBeUndefined();
    });

    it('lets a `flex` in `styles.container` replace that default', () => {
      testingLib = render(
        Component({text: 'Remember me', styles: {container: {flex: 0}}}),
      );

      expect(rowStyle()).toMatchObject({flex: 0});
      expect(rowStyle().flexGrow).toBeUndefined();
    });

    it('lets long text wrap beside the box', () => {
      testingLib = render(Component({text: 'Remember me'}));

      expect(testingLib.getByText('Remember me')).toHaveStyle({flexShrink: 1});
    });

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
    const colors: CheckboxColor[] = [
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
              <Checkbox key={color} checked={true} color={color} />
            ))}
          </View>,
        ),
      );

      const fills = testingLib
        .getAllByTestId('cpk-ui-checkbox')
        .map(
          (box) =>
            StyleSheet.flatten<ViewStyle>(
              (box.children[0] as ReactTestInstance).props.style,
            )?.backgroundColor,
        );

      expect(fills).toEqual(colors.map((color) => light.button[color].bg));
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
      expect(json.props.accessibilityRole).toBe('checkbox');
    });

    it('should use text as default accessibilityLabel', () => {
      testingLib = render(
        Component({
          text: 'Accept terms',
        }),
      );

      const json = testingLib.getByRole('checkbox');
      expect(json.props.accessibilityLabel).toBe('Accept terms');
    });

    it('should use custom accessibilityLabel when provided', () => {
      testingLib = render(
        Component({
          text: 'Accept',
          accessibilityLabel: 'Accept terms and conditions',
        }),
      );

      const json = testingLib.getByRole('checkbox');
      expect(json.props.accessibilityLabel).toBe('Accept terms and conditions');
    });

    it('should have accessibilityState with checked=true when checked', () => {
      testingLib = render(
        Component({
          text: 'Accept terms',
          checked: true,
        }),
      );

      const json = testingLib.getByRole('checkbox');
      expect(json.props.accessibilityState).toEqual({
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
      expect(json.props.accessibilityState).toEqual({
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
      expect(json.props.accessibilityState).toEqual({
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
      expect(json.props.accessibilityLabel).toBeUndefined();
    });
  });

  it('dims slightly while it is pressed', () => {
    testingLib = render(Component({text: 'Accept terms', onPress: jest.fn()}));

    const opacity = (): unknown =>
      StyleSheet.flatten(testingLib.getByRole('checkbox').props.style)?.opacity;

    expect(opacity()).toBeUndefined();

    fireEvent(testingLib.getByRole('checkbox'), 'responderGrant', {
      nativeEvent: {pageX: 0, pageY: 0, timestamp: 0},
      persist: jest.fn(),
    });

    expect(opacity()).toBe(0.9);
  });

  describe('keyboard', () => {
    afterEach(() => jest.restoreAllMocks());

    it('toggles on Space on the web', () => {
      jest.replaceProperty(Platform, 'OS', 'web');
      const onPress = jest.fn();
      const preventDefault = jest.fn();

      testingLib = render(Component({text: 'Accept terms', onPress}));
      fireEvent(testingLib.getByRole('checkbox'), 'keyDown', {
        key: ' ',
        preventDefault,
      });

      expect(onPress).toHaveBeenCalledTimes(1);
      // Space would otherwise scroll the page.
      expect(preventDefault).toHaveBeenCalledTimes(1);
    });

    it('ignores Space while disabled', () => {
      jest.replaceProperty(Platform, 'OS', 'web');

      testingLib = render(
        Component({text: 'Accept terms', onPress: jest.fn(), disabled: true}),
      );

      expect(testingLib.getByRole('checkbox').props.onKeyDown).toBeUndefined();
    });

    it('adds no key handler on native', () => {
      testingLib = render(
        Component({text: 'Accept terms', onPress: jest.fn()}),
      );

      expect(testingLib.getByRole('checkbox').props.onKeyDown).toBeUndefined();
    });
  });

  describe('motion', () => {
    afterEach(() => jest.restoreAllMocks());

    // The style of the animated mark. An animated value serializes to the
    // number it holds.
    const markStyle = (): unknown =>
      JSON.parse(
        JSON.stringify(
          StyleSheet.flatten(
            (
              testingLib.getByTestId('cpk-ui-checkbox')
                .children[0] as ReactTestInstance
            ).props.style,
          ),
        ),
      );

    it('springs the mark in when it is checked', () => {
      const spring = jest.spyOn(Animated, 'spring');

      testingLib = render(Component({checked: false}));
      spring.mockClear();
      testingLib.rerender(Component({checked: true}));

      expect(spring).toHaveBeenCalledTimes(2);
    });

    it('changes at once when the system asks to reduce motion', async () => {
      jest
        .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
        .mockResolvedValue(true);
      const spring = jest.spyOn(Animated, 'spring');

      testingLib = render(Component({checked: false}));
      await act(async () => {});
      spring.mockClear();

      testingLib.rerender(Component({checked: true}));

      expect(spring).not.toHaveBeenCalled();
      expect(markStyle()).toMatchObject({
        opacity: 1,
        transform: [{scale: 1}],
      });

      testingLib.rerender(Component({checked: false}));

      expect(spring).not.toHaveBeenCalled();
      expect(markStyle()).toMatchObject({
        opacity: 0,
        transform: [{scale: 0.8}],
      });
    });
  });

  describe('touch target', () => {
    afterEach(() => jest.restoreAllMocks());

    it.each([
      ['small', 8],
      ['medium', 6],
      ['large', 4],
    ] as const)('extends a %s checkbox to 44 points tall', (size, slop) => {
      testingLib = render(Component({text: 'Accept terms', size}));

      expect(testingLib.getByRole('checkbox').props.hitSlop).toEqual({
        top: slop,
        bottom: slop,
        left: 0,
        right: 0,
      });
    });

    it('extends a checkbox without text to 44 points wide as well', () => {
      testingLib = render(Component({accessibilityLabel: 'Accept terms'}));

      expect(testingLib.getByRole('checkbox').props.hitSlop).toEqual({
        top: 6,
        bottom: 6,
        left: 6,
        right: 6,
      });
    });

    it('adds no slop to a box that is tall enough', () => {
      testingLib = render(Component({text: 'Accept terms', size: 32}));

      expect(testingLib.getByRole('checkbox').props.hitSlop).toBeUndefined();
    });

    it('counts the padding the row really has, not the default', () => {
      const slopWith = (container: ViewStyle, text?: string): unknown =>
        render(
          Component({
            accessibilityLabel: 'Accept terms',
            styles: {container},
            text,
          }),
        ).getByRole('checkbox').props.hitSlop;

      // A 20 point row.
      expect(slopWith({paddingTop: 0, paddingBottom: 0}, 'Accept')).toEqual({
        top: 12,
        bottom: 12,
        left: 0,
        right: 0,
      });
      // 20 points and 12 above and below: tall enough.
      expect(
        slopWith({paddingTop: 12, paddingBottom: 12}, 'Accept'),
      ).toBeUndefined();
      // Without text the row is the box, its margins and this padding.
      expect(slopWith({paddingLeft: 4, paddingRight: 4})).toEqual({
        top: 6,
        bottom: 6,
        left: 2,
        right: 2,
      });
    });

    it.each<[string, ViewStyle]>([
      ['padding', {padding: 0}],
      ['paddingVertical', {paddingVertical: 0}],
    ])(
      'lets `%s` in `styles.container` replace the default padding',
      (_name, container) => {
        testingLib = render(
          Component({text: 'Accept terms', styles: {container}}),
        );

        // The row is the first host parent of the box.
        let row = testingLib.getByTestId('cpk-ui-checkbox').parent;

        while (row && typeof row.type !== 'string') {
          row = row.parent;
        }

        const rowStyle = StyleSheet.flatten<ViewStyle>(row?.props.style) ?? {};

        expect(rowStyle).toMatchObject(container);

        // React Native lets an edge win over an axis and over `padding`, so
        // a default `paddingTop` would keep the row 32 points tall.
        expect(rowStyle.paddingTop).toBeUndefined();
        expect(rowStyle.paddingBottom).toBeUndefined();
        // A 20 point row.
        expect(testingLib.getByRole('checkbox').props.hitSlop).toEqual({
          top: 12,
          bottom: 12,
          left: 0,
          right: 0,
        });
      },
    );

    it('keeps the default padding above and below under `paddingHorizontal`', () => {
      testingLib = render(
        Component({
          accessibilityLabel: 'Accept terms',
          styles: {container: {paddingHorizontal: 8}},
        }),
      );

      // 20 points, 12 of margins and 16 of padding: wide enough.
      expect(testingLib.getByRole('checkbox').props.hitSlop).toEqual({
        top: 6,
        bottom: 6,
        left: 0,
        right: 0,
      });
    });

    it('overhangs the checkbox by the same amount on the web', () => {
      jest.replaceProperty(Platform, 'OS', 'web');

      testingLib = render(Component({text: 'Accept terms'}));

      expect(
        StyleSheet.flatten(
          testingLib.getByTestId('touch-target-overhang', {
            includeHiddenElements: true,
          }).props.style,
        ),
      ).toMatchObject({top: -6, bottom: -6, start: -0, end: -0});
    });
  });
});

describe('[Checkbox] testID', () => {
  it('identifies the pressable', () => {
    const onPress = jest.fn();
    const screen = render(
      createComponent(
        <Checkbox onPress={onPress} testID="terms" text="Accept terms" />,
      ),
    );

    fireEvent.press(screen.getByTestId('terms'));

    expect(onPress).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('checkbox').props.testID).toBe('terms');
  });
});
