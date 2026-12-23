jest.mock('react-native/Libraries/Utilities/Platform', () => {
  const platform = {
    OS: 'web',
    select: (options: Record<string, unknown>) =>
      options.web ?? options.default,
  };

  return {...platform, default: platform};
});

import '@testing-library/jest-native/extend-expect';

import React, {type ReactElement} from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableHighlight,
  View,
} from 'react-native';
import {css} from 'kstyled';
import type {RenderAPI} from '@testing-library/react-native';
import {fireEvent, render, within} from '@testing-library/react-native';

import {createComponent, renderedContent} from '../../../../test/testUtils';
import {Button} from './Button';
import type {Props as ButtonProps} from './Button';
import {type ThemeType, ThemeProvider} from '../../../providers/ThemeProvider';
import {dark, light} from '../../../utils/colors';
import {contrastRatio} from '../../../utils/contrast';

let testingLib: RenderAPI;

const Component = ({
  props,
  themeType,
}: {
  props?: ButtonProps;
  themeType?: ThemeType;
}): ReactElement =>
  createComponent(<Button onPress={jest.fn} {...props} />, themeType);

describe('[Button]', () => {
  it('should render without crashing', () => {
    testingLib = render(Component({}));

    const json = testingLib.toJSON();
    expect(renderedContent(json)).toBeTruthy();
  });

  describe('Index', () => {
    it.each(['solid', 'outlined'] as const)(
      'keeps an intrinsic %s label complete through press',
      (type) => {
        const onPress = jest.fn();
        testingLib = render(
          Component({
            props: {
              text: 'Add entry',
              type,
              style: {alignSelf: 'center'},
              onPress,
            },
          }),
        );
        const content = within(
          testingLib.getByTestId('button-container'),
        ).UNSAFE_getAllByType(View)[0];
        expect(content.props.collapsable).toBe(false);
        expect(within(content).UNSAFE_getByType(Text).props.children).toBe(
          'Add entry',
        );
        expect(within(content).UNSAFE_getByType(Text).props.numberOfLines).toBe(
          1,
        );
        fireEvent.press(testingLib.getByText('Add entry'));
        expect(onPress).toHaveBeenCalledTimes(1);
        expect(
          within(
            testingLib.getByTestId('button-container'),
          ).UNSAFE_getAllByType(View)[0],
        ).toBe(content);
      },
    );

    it.each(['solid', 'outlined', 'text'] as const)(
      'preserves %s native parents through press, loading and retry',
      (type) => {
        const onPress = jest.fn();
        const props: ButtonProps = {
          type,
          text: 'Save',
          testID: 'save',
          onPress,
          styles: {disabled: {opacity: 0.82}},
        };
        testingLib = render(Component({props}));
        const container = testingLib.getByTestId('button-container');
        const parents = within(container).UNSAFE_getAllByType(View);
        expect(container.props.collapsable).toBe(false);
        expect(parents).toHaveLength(2);
        for (const parent of parents)
          expect(parent.props.collapsable).toBe(false);
        for (let round = 0; round < 3; round += 1) {
          fireEvent.press(testingLib.getByTestId('save'));
          testingLib.rerender(
            Component({props: {...props, disabled: true, loading: true}}),
          );
          expect(testingLib.getByTestId('loading-view')).toBe(container);
          const busyParents = within(container)
            .UNSAFE_getAllByType(View)
            .filter((node) => parents.includes(node));
          expect(busyParents).toEqual(parents);
          for (const parent of busyParents)
            expect(parent.props.collapsable).toBe(false);
          expect(testingLib.getByTestId('save')).toHaveAccessibilityState({
            busy: true,
            disabled: true,
          });
          fireEvent.press(testingLib.getByTestId('save'));
          expect(onPress).toHaveBeenCalledTimes(round + 1);
          testingLib.rerender(Component({props}));
          expect(testingLib.getByTestId('button-container')).toBe(container);
          expect(within(container).UNSAFE_getAllByType(View)).toEqual(parents);
          expect(testingLib.UNSAFE_queryByType(ActivityIndicator)).toBeNull();
        }
      },
    );

    describe('label wrapping', () => {
      const longLabel = 'Request an invitation to the shared workspace';
      const contentStyle = (): ReturnType<typeof StyleSheet.flatten> =>
        StyleSheet.flatten(
          within(
            testingLib.getByTestId('button-container'),
          ).UNSAFE_getAllByType(View)[0].props.style,
        );

      it('keeps string labels on one line, ending in an ellipsis inside the button', () => {
        // This file runs as the web, where a box does not shrink below its
        // unbroken text unless its minimum width is 0.
        testingLib = render(Component({props: {text: longLabel}}));

        const label = testingLib.getByText(longLabel);
        expect(label.props.numberOfLines).toBe(1);
        expect(label).toHaveStyle({flexShrink: 1, minWidth: 0});
        expect(contentStyle()).toMatchObject({flexShrink: 1, minWidth: 0});
      });

      it.each([0, 2])(
        'lets a long label wrap with numberOfLines=%s inside the button',
        (numberOfLines) => {
          testingLib = render(
            Component({props: {text: longLabel, numberOfLines}}),
          );

          const label = testingLib.getByText(longLabel);
          expect(label.props.numberOfLines).toBe(numberOfLines);
          expect(label).toHaveStyle({flexShrink: 1, textAlign: 'center'});
          expect(contentStyle()?.flexShrink).toBe(1);
        },
      );

      it('keeps the wrapping label through loading and lets styles override alignment', () => {
        const props: ButtonProps = {
          text: longLabel,
          numberOfLines: 0,
          styles: {text: {textAlign: 'left'}},
        };
        testingLib = render(Component({props}));
        testingLib.rerender(Component({props: {...props, loading: true}}));

        const label = testingLib.getByText(longLabel);
        expect(label.props.numberOfLines).toBe(0);
        expect(label).toHaveStyle({flexShrink: 1, textAlign: 'left'});
      });

      it('leaves element labels untouched', () => {
        testingLib = render(
          Component({
            props: {
              text: <Text testID="custom-label">{longLabel}</Text>,
              numberOfLines: 0,
            },
          }),
        );

        expect(
          testingLib.getByTestId('custom-label').props.numberOfLines,
        ).toBeUndefined();
      });
    });

    it('does not mount a spinner while idle', () => {
      testingLib = render(Component({}));

      expect(testingLib.UNSAFE_queryByType(ActivityIndicator)).toBeNull();
    });

    it('should render loading status', () => {
      testingLib = render(
        Component({props: {loading: true, text: 'Add entry'}}),
      );

      expect(testingLib.getByTestId('loading-view')).toBeTruthy();
      expect(testingLib.getByText('Add entry').props.numberOfLines).toBe(1);
      expect(testingLib.UNSAFE_getByType(ActivityIndicator)).toBeTruthy();
    });

    it.each([
      ['light', light],
      ['dark', dark],
    ] as const)(
      'draws a spinner that is seen on a solid button in the %s theme',
      (themeType, colors) => {
        testingLib = render(
          Component({props: {loading: true, type: 'solid'}, themeType}),
        );

        const fill = StyleSheet.flatten(
          testingLib.getByTestId('loading-view').props.style,
        ).backgroundColor;
        const {color} = testingLib.UNSAFE_getByType(ActivityIndicator).props;

        expect(fill).toBe(colors.button.disabled.bg);
        expect(contrastRatio(color, fill)).toBeGreaterThanOrEqual(3);
      },
    );

    it('draws the spinner in `loadingColor`', () => {
      testingLib = render(
        Component({props: {loading: true, loadingColor: 'red'}}),
      );

      expect(testingLib.UNSAFE_getByType(ActivityIndicator).props.color).toBe(
        'red',
      );
    });

    it('should render default disabled style when disabled', () => {
      testingLib = render(Component({props: {disabled: true}}));

      const loadingView = testingLib.getByTestId('button-container');
      expect(loadingView).toHaveStyle({borderTopColor: light.text.disabled});
    });

    it('expands the default dynamic padding for React Native', () => {
      testingLib = render(Component({}));

      expect(testingLib.getByTestId('button-container')).toHaveStyle({
        paddingTop: 12,
        paddingRight: 24,
        paddingBottom: 12,
        paddingLeft: 24,
      });
    });

    it('applies and removes hover styles from pointer events', () => {
      testingLib = render(Component({props: {testID: 'hover-button'}}));

      const button = testingLib.getByTestId('hover-button');
      const container = testingLib.getByTestId('button-container');

      fireEvent(button, 'pointerEnter');
      expect(container).toHaveStyle({shadowOpacity: 0.24});

      fireEvent(button, 'pointerLeave');
      expect(container).not.toHaveStyle({shadowOpacity: 0.24});
    });
  });

  describe('Disabled', () => {
    it('should render disabled status', () => {
      testingLib = render(Component({props: {disabled: true}}));

      const json = testingLib.toJSON();
      expect(renderedContent(json)).toBeTruthy();
    });

    it('should render disabled status with disabled style', () => {
      testingLib = render(
        Component({
          props: {
            disabled: true,
            styles: {
              disabled: css`
                background-color: yellow;
              `,
            },
          },
        }),
      );

      const button = testingLib.getByTestId('button-container');
      expect(button).toHaveStyle({backgroundColor: 'yellow'});
    });

    it('adds disabledText to the label of a disabled button, after text', () => {
      const styles = {text: {color: 'red'}, disabledText: {color: 'gray'}};

      testingLib = render(
        Component({props: {disabled: true, text: 'Save', styles}}),
      );
      expect(testingLib.getByText('Save')).toHaveStyle({color: 'gray'});

      testingLib.rerender(Component({props: {text: 'Save', styles}}));
      expect(testingLib.getByText('Save')).toHaveStyle({color: 'red'});
    });

    it('adds disabledText when there is no onPress, but not while loading alone', () => {
      const styles = {disabledText: {color: 'gray'}};

      testingLib = render(
        Component({props: {onPress: undefined, text: 'Save', styles}}),
      );
      expect(testingLib.getByText('Save')).toHaveStyle({color: 'gray'});

      testingLib.rerender(
        Component({props: {loading: true, text: 'Save', styles}}),
      );
      expect(
        testingLib.getByText('Save', {includeHiddenElements: true}),
      ).not.toHaveStyle({color: 'gray'});
    });

    it('should render container', () => {
      testingLib = render(
        Component({
          props: {
            styles: {
              container: css`
                background-color: blue;
              `,
            },
          },
        }),
      );

      const button = testingLib.getByTestId('button-container');
      expect(button).toHaveStyle({backgroundColor: 'blue'});
    });
  });

  describe('TextButton', () => {
    it('renders text button', () => {
      testingLib = render(
        Component({
          props: {
            testID: 'text-button',
            type: 'text',
          },
        }),
      );

      const json = testingLib.toJSON();
      expect(renderedContent(json)).toBeTruthy();
    });

    it('pads the label so the pressed underlay does not hug the glyphs', () => {
      testingLib = render(
        Component({
          props: {
            testID: 'text-button',
            text: 'Get started',
            type: 'text',
          },
        }),
      );

      expect(testingLib.getByTestId('button-container')).toHaveStyle({
        paddingTop: 8,
        paddingRight: 16,
        paddingBottom: 8,
        paddingLeft: 16,
      });
      expect(testingLib.getByTestId('text-button')).toHaveStyle({
        alignSelf: 'flex-start',
      });
    });

    it('keeps the pressed underlay on text buttons', () => {
      testingLib = render(
        Component({
          props: {
            testID: 'text-button',
            text: 'Get started',
            type: 'text',
          },
        }),
      );

      expect(
        testingLib.UNSAFE_getByType(TouchableHighlight).props.underlayColor,
      ).toBe(light.role.underlay);
    });

    it('lets touchableHighlightProps override the text-button underlay', () => {
      testingLib = render(
        Component({
          props: {
            testID: 'text-button',
            text: 'Get started',
            touchableHighlightProps: {
              underlayColor: 'rgba(255, 0, 0, 0.2)',
            },
            type: 'text',
          },
        }),
      );

      expect(
        testingLib.UNSAFE_getByType(TouchableHighlight).props.underlayColor,
      ).toBe('rgba(255, 0, 0, 0.2)');
    });

    it('does not fill a disabled text button with the solid disabled surface', () => {
      testingLib = render(
        Component({
          props: {
            disabled: true,
            text: 'Skip',
            type: 'text',
          },
        }),
      );

      expect(testingLib.getByTestId('button-container')).toHaveStyle({
        backgroundColor: 'transparent',
      });
    });
  });

  it('should render start and end elements', () => {
    testingLib = render(
      Component({props: {startElement: <Text />, endElement: <Text />}}),
    );

    const button = testingLib.getByTestId('button-container');

    expect(within(button).UNSAFE_getAllByType(Text)).toHaveLength(3);
  });

  it('gives icons the final custom foreground from nested style arrays', () => {
    testingLib = render(
      Component({
        props: {
          startElement: <Text testID="leading-icon" />,
          styles: {
            container: [
              {backgroundColor: 'initial-background'},
              {backgroundColor: 'brand-background'},
            ],
            text: [{color: 'initial-foreground'}, {color: 'brand-foreground'}],
          },
          text: 'Invite',
        },
      }),
    );

    expect(testingLib.getByTestId('leading-icon')).toHaveStyle({
      color: 'brand-foreground',
    });
  });

  describe('[Button] Interaction', () => {
    let cnt = 1;

    it('should simulate onPress', () => {
      testingLib = render(
        Component({
          props: {
            onPress: () => cnt++,
          },
        }),
      );

      const button = testingLib.getByTestId('button-container');

      fireEvent.press(button);

      expect(cnt).toBe(2);
    });
  });

  describe('[Button] color', () => {
    it('should renders primary color', () => {
      testingLib = render(Component({props: {color: 'primary'}}));

      const button = testingLib.getByTestId('button-container');
      expect(button).toHaveStyle({backgroundColor: light.button.primary.bg});
    });

    it('should renders secondary color', () => {
      testingLib = render(Component({props: {color: 'secondary'}}));

      const button = testingLib.getByTestId('button-container');
      expect(button).toHaveStyle({
        backgroundColor: light.button.secondary.bg,
      });
    });

    it('should renders success color', () => {
      testingLib = render(Component({props: {color: 'success'}}));

      const button = testingLib.getByTestId('button-container');
      expect(button).toHaveStyle({backgroundColor: light.button.success.bg});
    });

    it('should renders warning color', () => {
      testingLib = render(Component({props: {color: 'warning'}}));

      const button = testingLib.getByTestId('button-container');
      expect(button).toHaveStyle({backgroundColor: light.button.warning.bg});
    });

    it('renders danger color', () => {
      testingLib = render(Component({props: {color: 'danger'}}));

      const button = testingLib.getByTestId('button-container');
      expect(button).toHaveStyle({backgroundColor: light.button.danger.bg});
    });

    it('should renders info color', () => {
      testingLib = render(Component({props: {color: 'info'}}));

      const button = testingLib.getByTestId('button-container');
      expect(button).toHaveStyle({backgroundColor: light.button.info.bg});
    });

    it('should renders light color', () => {
      testingLib = render(Component({props: {color: 'light'}}));

      const button = testingLib.getByTestId('button-container');
      expect(button).toHaveStyle({backgroundColor: light.button.light.bg});
    });
  });

  describe('[Button] - dark mode', () => {
    it('should render button', () => {
      testingLib = render(Component({themeType: 'dark'}));

      const button = testingLib.getByTestId('button-container');
      expect(button).toHaveStyle({backgroundColor: dark.button.primary.bg});
    });

    it('should renders danger color', () => {
      testingLib = render(
        Component({
          props: {
            text: 'my-button',
            color: 'danger',
          },
          themeType: 'dark',
        }),
      );

      const button = testingLib.getByTestId('button-container');
      expect(button).toHaveStyle({backgroundColor: dark.button.danger.bg});
    });
  });

  describe('[Button] outlined', () => {
    it.each(['outlined', 'text'] as const)(
      'writes the label of a light %s button in the text color of the fill',
      (type) => {
        testingLib = render(
          Component({props: {color: 'light', text: 'Skip', type}}),
        );

        // The pale fill itself is 1.2:1 on the page.
        expect(testingLib.getByText('Skip')).toHaveStyle({
          color: light.button.light.text,
        });
      },
    );

    it('should render [type=outlined] button', () => {
      testingLib = render(
        Component({
          props: {type: 'outlined'},
        }),
      );

      const button = testingLib.getByTestId('button-container');
      expect(button).toHaveStyle({backgroundColor: light.bg.basic});
    });

    it('should render [type=outlined] button with [color=primary]', () => {
      testingLib = render(
        Component({
          props: {
            type: 'outlined',
            color: 'primary',
          },
        }),
      );

      const button = testingLib.getByTestId('button-container');
      expect(button).toHaveStyle({
        backgroundColor: light.bg.basic,
        borderBottomColor: light.button.primary.bg,
      });
    });

    it('should render [type=outlined] button with [color=secondary]', () => {
      testingLib = render(
        Component({
          props: {
            type: 'outlined',
            color: 'secondary',
          },
        }),
      );

      const button = testingLib.getByTestId('button-container');
      expect(button).toHaveStyle({
        backgroundColor: light.bg.basic,
        borderBottomColor: light.button.secondary.bg,
      });
    });

    it('should render [type=outlined] button with [color=success]', () => {
      testingLib = render(
        Component({
          props: {
            type: 'outlined',
            color: 'success',
          },
        }),
      );

      const button = testingLib.getByTestId('button-container');

      expect(button).toHaveStyle({
        backgroundColor: light.bg.basic,
        // The success fill is too faint as a line on the page; the role
        // color of the same name takes its place.
        borderBottomColor: light.role.success,
      });
    });

    it('should render [type=outlined] button with [color=warning]', () => {
      testingLib = render(
        Component({
          props: {
            type: 'outlined',
            color: 'warning',
          },
        }),
      );

      const button = testingLib.getByTestId('button-container');

      expect(button).toHaveStyle({
        backgroundColor: light.bg.basic,
        borderBottomColor: light.role.warning,
      });
    });

    it('should render [type=outlined] button with [color=danger]', () => {
      testingLib = render(
        Component({
          props: {
            type: 'outlined',
            color: 'danger',
          },
        }),
      );

      const button = testingLib.getByTestId('button-container');

      expect(button).toHaveStyle({
        backgroundColor: light.bg.basic,
        borderBottomColor: light.button.danger.bg,
      });
    });

    it('should render [type=outlined] button with [color=info]', () => {
      testingLib = render(
        Component({
          props: {
            type: 'outlined',
            color: 'info',
          },
        }),
      );

      const button = testingLib.getByTestId('button-container');

      expect(button).toHaveStyle({
        backgroundColor: light.bg.basic,
        borderBottomColor: light.button.info.bg,
      });
    });

    it('should render [type=outlined] button with [color=light]', () => {
      testingLib = render(
        Component({
          props: {
            type: 'outlined',
            color: 'light',
          },
        }),
      );

      const button = testingLib.getByTestId('button-container');

      expect(button).toHaveStyle({
        backgroundColor: light.bg.basic,
        borderBottomColor: light.button.light.bg,
      });
    });

    it('should render [type=outlined] `disabled` button', () => {
      testingLib = render(
        Component({
          props: {
            type: 'outlined',
            disabled: true,
            text: 'my-button',
          },
        }),
      );

      const text = testingLib.getByText('my-button');
      expect(text).toHaveStyle({color: light.button.disabled.text});
    });
  });

  describe('Outlined - dark mode', () => {
    it('should render [type=outlined] [color=primary] button', () => {
      testingLib = render(
        Component({
          props: {
            type: 'outlined',
            color: 'primary',
          },
          themeType: 'dark',
        }),
      );

      const button = testingLib.getByTestId('button-container');
      expect(button).toHaveStyle({borderBottomColor: dark.button.primary.bg});
    });

    it('should render [type=outlined] [color=secondary] button', () => {
      testingLib = render(
        Component({
          props: {
            type: 'outlined',
            color: 'secondary',
          },
          themeType: 'dark',
        }),
      );

      const button = testingLib.getByTestId('button-container');
      expect(button).toHaveStyle({
        borderBottomColor: dark.button.secondary.bg,
      });
    });

    it('should render [type=outlined] [color=success] button', () => {
      testingLib = render(
        Component({
          props: {
            type: 'outlined',
            color: 'success',
          },
          themeType: 'dark',
        }),
      );

      const button = testingLib.getByTestId('button-container');
      expect(button).toHaveStyle({borderBottomColor: dark.button.success.bg});
    });

    it('should render [type=outlined] [color=warning] button', () => {
      testingLib = render(
        Component({
          props: {
            type: 'outlined',
            color: 'warning',
          },
          themeType: 'dark',
        }),
      );

      const button = testingLib.getByTestId('button-container');
      expect(button).toHaveStyle({borderBottomColor: dark.button.warning.bg});
    });

    it('should render [type=outlined] [color=danger] button', () => {
      testingLib = render(
        Component({
          props: {
            type: 'outlined',
            color: 'danger',
          },
          themeType: 'dark',
        }),
      );

      const button = testingLib.getByTestId('button-container');
      expect(button).toHaveStyle({borderBottomColor: dark.button.danger.bg});
    });

    it('should [type=outlined] [color=light] button', () => {
      testingLib = render(
        Component({
          props: {
            type: 'outlined',
            color: 'light',
          },
          themeType: 'dark',
        }),
      );

      const button = testingLib.getByTestId('button-container');
      expect(button).toHaveStyle({borderBottomColor: dark.button.light.bg});
    });

    it('should render [type=outlined] [color=info] button', () => {
      testingLib = render(
        Component({
          props: {
            type: 'outlined',
            color: 'info',
          },
          themeType: 'dark',
        }),
      );

      const button = testingLib.getByTestId('button-container');
      expect(button).toHaveStyle({borderBottomColor: dark.button.info.bg});
    });

    it('should render [type=outlined] `disabled` button', () => {
      testingLib = render(
        Component({
          props: {
            type: 'outlined',
            disabled: true,
            text: 'my-button',
          },
          themeType: 'dark',
        }),
      );

      const text = testingLib.getByText('my-button');
      expect(text).toHaveStyle({color: dark.button.disabled.text});
    });
  });

  describe('[Button] sizes', () => {
    it('should render [large] button', () => {
      testingLib = render(
        Component({
          props: {size: 'large'},
        }),
      );

      expect(testingLib.getByTestId('button-container')).toBeTruthy();
    });

    it('should render [small] button', () => {
      testingLib = render(
        Component({
          props: {
            size: 'small',
            color: 'danger',
          },
          themeType: 'dark',
        }),
      );

      expect(testingLib.getByTestId('button-container')).toBeTruthy();
    });
  });

  describe('[Button] borderRadius', () => {
    it('should render with given borderRadius', () => {
      const borderRadius = 10;

      testingLib = render(
        Component({
          props: {
            borderRadius: borderRadius,
          },
        }),
      );

      const button = testingLib.getByTestId('button-container');
      expect(button).toHaveStyle({borderRadius: borderRadius});
    });
  });

  describe('[Button] accessibility', () => {
    it('should have accessibilityRole="button"', () => {
      testingLib = render(
        Component({
          props: {
            testID: 'a11y-button',
            text: 'Click me',
          },
        }),
      );

      const button = testingLib.getByTestId('a11y-button');
      expect(button.props.accessibilityRole).toBe('button');
    });

    it('should use text as default accessibilityLabel', () => {
      testingLib = render(
        Component({
          props: {
            testID: 'a11y-button',
            text: 'Submit',
          },
        }),
      );

      const button = testingLib.getByTestId('a11y-button');
      expect(button.props.accessibilityLabel).toBe('Submit');
    });

    it('should use custom accessibilityLabel when provided', () => {
      testingLib = render(
        Component({
          props: {
            testID: 'a11y-button',
            text: 'Submit',
            accessibilityLabel: 'Submit form',
          },
        }),
      );

      const button = testingLib.getByTestId('a11y-button');
      expect(button.props.accessibilityLabel).toBe('Submit form');
    });

    it('should have undefined accessibilityLabel when text is ReactElement', () => {
      testingLib = render(
        Component({
          props: {
            testID: 'a11y-button',
            text: <Text>Custom</Text>,
          },
        }),
      );

      const button = testingLib.getByTestId('a11y-button');
      expect(button.props.accessibilityLabel).toBeUndefined();
    });

    it('should allow custom accessibilityLabel with ReactElement text', () => {
      testingLib = render(
        Component({
          props: {
            testID: 'a11y-button',
            text: <Text>Custom</Text>,
            accessibilityLabel: 'Custom button',
          },
        }),
      );

      const button = testingLib.getByTestId('a11y-button');
      expect(button.props.accessibilityLabel).toBe('Custom button');
    });

    it('should expose busy and disabled states while loading', () => {
      testingLib = render(
        Component({
          props: {
            loading: true,
            testID: 'a11y-button',
            text: 'Submit',
          },
        }),
      );

      const button = testingLib.getByTestId('a11y-button');
      expect(button.props.accessibilityState).toEqual(
        expect.objectContaining({busy: true, disabled: true}),
      );
    });
  });

  describe('[Button] custom theme', () => {
    it('should render with custom primary color from theme', () => {
      const customTheme = {
        light: {
          button: {
            primary: {
              bg: '#FF5733',
              text: '#FFFFFF',
            },
          },
        },
      };

      testingLib = render(
        <ThemeProvider customTheme={customTheme}>
          <Button color="primary" onPress={jest.fn} testID="custom-button" />
        </ThemeProvider>,
      );

      const button = testingLib.getByTestId('button-container');
      expect(button).toHaveStyle({backgroundColor: '#FF5733'});
    });

    it('should render with custom primary color in dark mode', () => {
      const customTheme = {
        dark: {
          button: {
            primary: {
              bg: '#00BFFF',
              text: '#000000',
            },
          },
        },
      };

      testingLib = render(
        <ThemeProvider initialThemeType="dark" customTheme={customTheme}>
          <Button color="primary" onPress={jest.fn} testID="custom-button" />
        </ThemeProvider>,
      );

      const button = testingLib.getByTestId('button-container');
      expect(button).toHaveStyle({backgroundColor: '#00BFFF'});
    });

    it('should render outlined button with custom primary color', () => {
      const customTheme = {
        light: {
          button: {
            primary: {
              bg: '#9C27B0',
              text: '#FFFFFF',
            },
          },
        },
      };

      testingLib = render(
        <ThemeProvider customTheme={customTheme}>
          <Button
            type="outlined"
            color="primary"
            onPress={jest.fn}
            testID="custom-button"
          />
        </ThemeProvider>,
      );

      const button = testingLib.getByTestId('button-container');
      expect(button).toHaveStyle({borderBottomColor: '#9C27B0'});
    });
  });
});
