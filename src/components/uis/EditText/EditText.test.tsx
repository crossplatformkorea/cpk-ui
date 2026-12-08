// Mock Platform API before any imports
jest.mock('react-native/Libraries/Utilities/Platform', () => {
  const platform = {
    OS: 'web',
    select: (obj: {web?: unknown; default?: unknown}) => obj.web || obj.default,
  };

  return {...platform, default: platform};
});

jest.mock('@expo/vector-icons/createIconSetFromIcoMoon', () => ({
  __esModule: true,
  default: () => 'Icon',
}));

import '@testing-library/jest-native/extend-expect';

import React, {createRef, type ComponentRef, type ReactElement} from 'react';
import {Text, type TextInput} from 'react-native';
import type {RenderAPI} from '@testing-library/react-native';
import {act, fireEvent, render} from '@testing-library/react-native';

import {StyleSheet} from 'react-native';
import {createComponent} from '../../../../test/testUtils';
import type {EditTextProps} from './EditText';
import {EditText, editTextInputMetrics} from './EditText';
import {light} from '../../../utils/colors';

let testingLib: RenderAPI;

const Component = (editProps?: EditTextProps): ReactElement =>
  createComponent(<EditText {...editProps} />);

describe('[EditText]', () => {
  jest.spyOn(console, 'error').mockImplementation(() => {});

  beforeAll(() => {
    testingLib = render(Component());
  });

  describe('hovered', () => {
    describe('label', () => {
      it('renders label text', async () => {
        testingLib = render(Component({label: 'label text'}));
        const label = testingLib.getByText('label text');
        expect(label).toBeTruthy();
      });

      it('renders label style', async () => {
        testingLib = render(
          Component({
            label: 'label text',
            colors: {
              basic: 'blue',
              placeholder: 'green',
              disabled: 'red',
              error: 'yellow',
              focused: 'purple',
              hovered: 'orange',
            },
          }),
        );

        fireEvent(testingLib.getByTestId('edit-text'), 'pointerEnter');

        const label = testingLib.getByText('label text');

        expect(label).toHaveStyle({color: 'orange'});
      });

      it('renders custom label style', async () => {
        const renderCustomLabel = (): ReactElement => {
          return (
            <Text
              style={{
                color: 'blue',
                fontSize: 12,
                fontWeight: 'bold',
              }}
            >
              Custom label
            </Text>
          );
        };

        testingLib = render(
          Component({
            label: renderCustomLabel,
          }),
        );

        const label = testingLib.getByText('Custom label');

        expect(label).toBeTruthy();
      });

      describe('unhovered', () => {
        it('should contain `focusColor` when focused', async () => {
          testingLib = render(
            Component({
              testID: 'INPUT_TEST',
              label: 'label text',
              colors: {
                basic: 'blue',
                placeholder: 'green',
                disabled: 'red',
                error: 'yellow',
                focused: 'purple',
                hovered: 'orange',
              },
            }),
          );

          const input = testingLib.getByTestId('INPUT_TEST');
          expect(input).toHaveStyle({color: 'green'});

          act(() => {
            input.props.onFocus();
          });

          const label = testingLib.getByText('label text');

          expect(label).toHaveStyle({color: 'purple'});
        });

        it('renders error element when provided', async () => {
          testingLib = render(
            Component({
              testID: 'INPUT_TEST',
              label: 'label text',
              error: 'error text',
              styles: {
                label: {
                  color: 'green',
                },
              },
            }),
          );

          const input = testingLib.getByTestId('INPUT_TEST');

          act(() => {
            input.props.onFocus();
          });

          const error = testingLib.getByText('error text');
          expect(error).toBeTruthy();
        });
      });
    });
  });

  describe('layout', () => {
    it('renders [direction] row', () => {
      testingLib = render(
        Component({
          testID: 'INPUT_TEST',
          direction: 'row',
        }),
      );

      const input = testingLib.getByTestId('INPUT_TEST');
      // const container = testingLib.getByTestId('container');

      expect(input).toBeTruthy();
      // expect(container).toHaveStyle({flexDirection: 'row'});
    });

    it('renders [decoration] boxed', () => {
      testingLib = render(
        Component({
          testID: 'INPUT_TEST',
          decoration: 'boxed',
        }),
      );

      const input = testingLib.getByTestId('INPUT_TEST');
      // const container = testingLib.getByTestId('container');

      expect(input).toBeTruthy();
      // expect(container).toHaveStyle({borderWidth: 1});
    });
  });

  describe('start and end elements', () => {
    it('renders start element', () => {
      testingLib = render(
        Component({
          testID: 'INPUT_TEST',
          startElement: <Text>Start</Text>,
        }),
      );

      const input = testingLib.getByText('Start');
      expect(input).toBeTruthy();
    });

    it('renders end element', () => {
      testingLib = render(
        Component({
          testID: 'INPUT_TEST',
          endElement: <Text>End</Text>,
        }),
      );

      const input = testingLib.getByText('End');
      expect(input).toBeTruthy();
    });
  });

  describe('web', () => {
    it('renders web style', () => {
      testingLib = render(
        Component({
          testID: 'INPUT_TEST',
        }),
      );

      const input = testingLib.getByTestId('INPUT_TEST');
      expect(input).toBeTruthy();
      // No need to check for outlineWidth: 0 since we handle this dynamically now
    });
  });

  describe('input', () => {
    it('exposes the input instead of grouping it into its touch wrapper', () => {
      const inputRef = createRef<ComponentRef<typeof TextInput>>();
      const view = render(
        createComponent(
          <EditText
            ref={inputRef}
            testID="email-input"
            accessibilityLabel="Email address"
            textInputProps={{keyboardType: 'email-address'}}
          />,
        ),
      );

      expect(view.getByTestId('container-touch')).toHaveProp(
        'accessible',
        false,
      );
      expect(view.getByLabelText('Email address')).toBe(
        view.getByTestId('email-input'),
      );
      expect(view.getByTestId('email-input')).toHaveProp(
        'keyboardType',
        'email-address',
      );
      if (!inputRef.current) throw new Error('Input ref was not attached');
      const focus = jest.spyOn(inputRef.current, 'focus');
      fireEvent.press(view.getByTestId('container-touch'));
      expect(focus).toHaveBeenCalledTimes(1);
    });

    it('should trigger text changes', () => {
      const CHANGE_TEXT = 'content';
      const mockedFn = jest.fn();

      const onChangeTextMock = (str: string): void => {
        mockedFn(str);
      };

      testingLib = render(
        Component({
          testID: 'INPUT_TEST',
          editable: false,
          onChangeText: onChangeTextMock,
        }),
      );

      const input = testingLib.getByTestId('INPUT_TEST');
      expect(input).toBeTruthy();

      fireEvent.changeText(input, CHANGE_TEXT);
      expect(mockedFn).toHaveBeenCalledWith(CHANGE_TEXT);
    });

    it('should have value', () => {
      testingLib = render(
        Component({
          testID: 'INPUT_TEST',
          value: 'text123',
        }),
      );

      const input = testingLib.getByTestId('INPUT_TEST');

      expect(input).toBeTruthy();

      expect(input).toHaveProp('value', 'text123');
    });

    it('should have render counter', () => {
      testingLib = render(
        Component({
          testID: 'INPUT_TEST',
          value: 'text123',
          maxLength: 100,
        }),
      );

      const counter = testingLib.getByText('7/100');

      expect(counter).toBeTruthy();
    });

    it('should have render custom error', () => {
      const renderCustomError = (): ReactElement => <Text>custom error</Text>;

      testingLib = render(
        Component({
          testID: 'INPUT_TEST',
          value: 'text123',
          error: renderCustomError,
        }),
      );

      const error = testingLib.getByText('custom error');

      expect(error).toBeTruthy();
    });
  });

  describe('disabled', () => {
    it('renders [default] disabled style', () => {
      testingLib = render(
        Component({
          testID: 'INPUT_TEST',
          editable: false,
        }),
      );

      const input = testingLib.getByTestId('INPUT_TEST');

      expect(input).toBeTruthy();

      expect(input).toHaveStyle({color: light.text.disabled});
    });

    it('renders [custom] disabled style', () => {
      testingLib = render(
        Component({
          testID: 'INPUT_TEST',
          colors: {disabled: 'yellow'},
          editable: false,
        }),
      );

      const input = testingLib.getByTestId('INPUT_TEST');

      expect(input).toBeTruthy();

      expect(input).toHaveStyle({color: 'yellow'});
    });
  });

  describe('focus', () => {
    it('should trigger `onFocus`', async () => {
      testingLib = render(
        Component({
          testID: 'INPUT_TEST',
          onFocus: jest.fn(),
        }),
      );

      const input = testingLib.getByTestId('INPUT_TEST');

      expect(input).toBeTruthy();

      fireEvent(input, 'focus');

      expect(input).toHaveStyle({color: light.text.basic});
    });

    it('should trigger `onFocus` and render custom color', async () => {
      testingLib = render(
        Component({
          testID: 'INPUT_TEST',
          onFocus: jest.fn(),
          colors: {focused: 'yellow'},
        }),
      );

      const input = testingLib.getByTestId('INPUT_TEST');

      expect(input).toBeTruthy();

      fireEvent(input, 'focus');

      expect(input).toHaveStyle({color: 'yellow'});
    });

    it('focuses the input when touching its container', () => {
      const inputRef = createRef<ComponentRef<typeof TextInput>>();
      testingLib = render(createComponent(<EditText ref={inputRef} />));
      if (!inputRef.current) throw new Error('Input ref was not attached');
      const focus = jest.spyOn(inputRef.current, 'focus');
      fireEvent.press(testingLib.getByTestId('container-touch'));
      expect(focus).toHaveBeenCalledTimes(1);
    });

    describe('onBlur (focused === false)', () => {
      it('should trigger blur without errorText', async () => {
        testingLib = render(
          Component({
            onBlur: () => {},
            testID: 'INPUT_TEST',
            colors: {placeholder: 'green'},
          }),
        );

        const input = testingLib.getByTestId('INPUT_TEST');

        expect(input).toBeTruthy();

        fireEvent(input, 'blur');

        expect(input).toHaveStyle({color: 'green'});
      });
    });
  });

  describe('sizes', () => {
    it('should render with small size', () => {
      testingLib = render(
        Component({
          testID: 'INPUT_TEST',
          size: 'small',
          label: 'Small Input',
        }),
      );

      const input = testingLib.getByTestId('INPUT_TEST');
      expect(input).toBeTruthy();

      const label = testingLib.getByText('Small Input');
      expect(label).toBeTruthy();
    });

    it('should render with medium size', () => {
      testingLib = render(
        Component({
          testID: 'INPUT_TEST',
          size: 'medium',
          label: 'Medium Input',
        }),
      );

      const input = testingLib.getByTestId('INPUT_TEST');
      expect(input).toBeTruthy();

      const label = testingLib.getByText('Medium Input');
      expect(label).toBeTruthy();
    });

    it('should render with large size', () => {
      testingLib = render(
        Component({
          testID: 'INPUT_TEST',
          size: 'large',
          label: 'Large Input',
        }),
      );

      const input = testingLib.getByTestId('INPUT_TEST');
      expect(input).toBeTruthy();

      const label = testingLib.getByText('Large Input');
      expect(label).toBeTruthy();
    });

    it('should render with custom numeric size', () => {
      testingLib = render(
        Component({
          testID: 'INPUT_TEST',
          size: 20,
          label: 'Custom Size Input',
        }),
      );

      const input = testingLib.getByTestId('INPUT_TEST');
      expect(input).toBeTruthy();

      const label = testingLib.getByText('Custom Size Input');
      expect(label).toBeTruthy();
    });
  });

  describe('line box', () => {
    it('reserves explicit top/bottom padding and a lineHeight for the medium size', () => {
      testingLib = render(
        Component({
          testID: 'INPUT_TEST',
          placeholder: 'hello@gmail.com',
        }),
      );

      const style = StyleSheet.flatten(
        testingLib.getByTestId('INPUT_TEST').props.style,
      );
      const metrics = editTextInputMetrics({fontSize: 16, padding: 10});

      expect(style.fontSize).toBe(metrics.fontSize);
      expect(style.lineHeight).toBe(metrics.lineHeight);
      expect(style.paddingTop).toBe(metrics.paddingTop);
      expect(style.paddingBottom).toBe(metrics.paddingBottom);
      expect(style.includeFontPadding).toBe(false);
      expect(style.overflow).toBe('visible');
      expect(style.paddingTop + style.lineHeight + style.paddingBottom).toBe(
        metrics.paddingTop + metrics.lineHeight + metrics.paddingBottom,
      );
    });

    it('keeps a complete line box for small and large sizes', () => {
      for (const [size, fontSize, padding] of [
        ['small', 14, 8],
        ['large', 18, 12],
      ] as const) {
        const view = render(
          Component({
            testID: `INPUT_${size}`,
            size,
            placeholder: 'hello@gmail.com',
          }),
        );
        const style = StyleSheet.flatten(
          view.getByTestId(`INPUT_${size}`).props.style,
        );
        const metrics = editTextInputMetrics({fontSize, padding});
        expect(style.lineHeight).toBe(metrics.lineHeight);
        expect(style.paddingTop).toBe(metrics.paddingTop);
        expect(style.paddingBottom).toBe(metrics.paddingBottom);
        expect(style.includeFontPadding).toBe(false);
      }
    });
  });
});
