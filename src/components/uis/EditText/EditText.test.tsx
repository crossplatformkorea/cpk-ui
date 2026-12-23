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

import React, {
  createRef,
  useEffect,
  type ComponentRef,
  type ReactElement,
} from 'react';
import {Text, type TextInput} from 'react-native';
import type {RenderAPI} from '@testing-library/react-native';
import {act, fireEvent, render, within} from '@testing-library/react-native';

import {StyleSheet} from 'react-native';
import {createComponent} from '../../../../test/testUtils';
import type {EditTextProps} from './EditText';
import {EditText, editTextInputMetrics} from './EditText';
import {light} from '../../../utils/colors';

let testingLib: RenderAPI;

type TestInstance = ReturnType<RenderAPI['getByTestId']>;

/** The nearest host view above a node: the one that carries the styles. */
const hostParent = (node: TestInstance): TestInstance => {
  let parent = node.parent;

  while (parent && typeof parent.type !== 'string') parent = parent.parent;
  if (!parent) throw new Error('The node has no host parent');

  return parent;
};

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
          expect(input).toHaveStyle({color: 'blue'});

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
    it('renders [direction] row with the label beside the field', () => {
      testingLib = render(
        Component({
          testID: 'INPUT_TEST',
          decoration: 'boxed',
          direction: 'row',
          label: 'Email',
        }),
      );

      const row = testingLib.getByTestId('label-and-field');

      expect(row).toHaveStyle({
        alignItems: 'center',
        flexDirection: 'row',
        gap: 10,
      });
      // The label and the input are both inside the one row.
      expect(within(row).getByText('Email')).toBeTruthy();
      expect(within(row).getByTestId('INPUT_TEST')).toBeTruthy();
      // The field takes the width the label leaves, starting from its own.
      expect(testingLib.getByTestId('container-touch')).toHaveStyle({
        flexGrow: 1,
        flexShrink: 1,
        flexDirection: 'row',
      });
      expect(
        StyleSheet.flatten(
          testingLib.getByTestId('container-touch').props.style,
        ).flex,
      ).toBeUndefined();
      // No space is kept below a label that sits beside the field, and the
      // text starts at the edge of the field.
      expect(hostParent(testingLib.getByText('Email'))).toHaveStyle({
        marginBottom: 0,
      });
      expect(testingLib.getByTestId('INPUT_TEST')).toHaveStyle({
        paddingLeft: 0,
      });
    });

    it('is as wide as its placeholder or text where nothing stretches it', () => {
      testingLib = render(
        Component({
          placeholder: 'you@example.com',
          textInputProps: {testID: 'INPUT_TEST'},
        }),
      );

      const style = StyleSheet.flatten(
        testingLib.getByTestId('INPUT_TEST').props.style,
      );

      // `flex: 1` starts from no width: in a parent that centers the field,
      // iOS and Android then cut the placeholder.
      expect(style).toMatchObject({flexGrow: 1, flexShrink: 1});
      expect(style.flex).toBeUndefined();
    });

    it('lets a `flex` in `styles.input` replace that default', () => {
      testingLib = render(
        Component({
          styles: {input: {flex: 0, width: 80}},
          textInputProps: {testID: 'INPUT_TEST'},
        }),
      );

      const style = StyleSheet.flatten(
        testingLib.getByTestId('INPUT_TEST').props.style,
      );

      // React Native lets an explicit `flexGrow` win over `flex`, so the
      // default has to step aside.
      expect(style).toMatchObject({flex: 0, width: 80});
      expect(style.flexGrow).toBeUndefined();
      expect(style.flexShrink).toBeUndefined();
    });

    it('renders [direction] column with the label above the field', () => {
      testingLib = render(
        Component({
          testID: 'INPUT_TEST',
          decoration: 'boxed',
          label: 'Email',
        }),
      );

      // The label and the field stay direct children of the outer view.
      expect(testingLib.queryByTestId('label-and-field')).toBeNull();
      expect(testingLib.getByTestId('container-touch')).toHaveStyle({
        flexDirection: 'column',
      });
      expect(
        StyleSheet.flatten(
          testingLib.getByTestId('container-touch').props.style,
        ).flex,
      ).toBeUndefined();
      expect(hostParent(testingLib.getByText('Email'))).toHaveStyle({
        marginBottom: 14,
      });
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

    it('calls a function element with the color and the status', () => {
      testingLib = render(
        Component({
          testID: 'INPUT_TEST',
          colors: {placeholder: 'green', focused: 'purple'},
          startElement: ({color, status}) => (
            <Text style={{color}}>{`start ${status}`}</Text>
          ),
          endElement: ({color, status}) => (
            <Text style={{color}}>{`end ${status}`}</Text>
          ),
        }),
      );

      expect(testingLib.getByText('start basic')).toHaveStyle({
        color: 'green',
      });
      expect(testingLib.getByText('end basic')).toHaveStyle({color: 'green'});

      fireEvent(testingLib.getByTestId('INPUT_TEST'), 'focus');

      expect(testingLib.getByText('start focused')).toHaveStyle({
        color: 'purple',
      });
      expect(testingLib.getByText('end focused')).toHaveStyle({
        color: 'purple',
      });
    });

    it('renders nothing for a null element', () => {
      testingLib = render(
        Component({
          testID: 'INPUT_TEST',
          startElement: null,
          endElement: null,
        }),
      );

      expect(testingLib.getByTestId('INPUT_TEST')).toBeTruthy();
    });
  });

  describe('refs', () => {
    it('gives the input to `inputRef` and to the forwarded ref at once', () => {
      const inputRef = createRef<ComponentRef<typeof TextInput>>();
      const forwardedRef = createRef<ComponentRef<typeof TextInput>>();
      const view = render(
        createComponent(<EditText inputRef={inputRef} ref={forwardedRef} />),
      );

      if (!inputRef.current) throw new Error('inputRef was not attached');
      expect(inputRef.current).toBe(forwardedRef.current);

      const focus = jest.spyOn(inputRef.current, 'focus');
      fireEvent.press(view.getByTestId('container-touch'));
      expect(focus).toHaveBeenCalledTimes(1);

      view.unmount();
      expect(inputRef.current).toBeNull();
      expect(forwardedRef.current).toBeNull();
    });

    it('focuses the input from its border when the caller passes a callback ref', () => {
      const held: {input: ComponentRef<typeof TextInput> | null} = {
        input: null,
      };
      const view = render(
        createComponent(
          <EditText
            ref={(input) => {
              held.input = input;
            }}
          />,
        ),
      );

      if (!held.input) throw new Error('The callback ref was not called');
      const focus = jest.spyOn(held.input, 'focus');
      fireEvent.press(view.getByTestId('container-touch'));
      expect(focus).toHaveBeenCalledTimes(1);
    });
  });

  describe('refs that change or clean up', () => {
    type Input = ComponentRef<typeof TextInput>;

    it('runs the cleanup a callback ref returns, in place of calling it with null', () => {
      const cleanup = jest.fn();
      const callback = jest.fn((input: Input | null) => {
        void input;

        return cleanup;
      });
      const view = render(createComponent(<EditText ref={callback} />));

      expect(callback).toHaveBeenCalledTimes(1);
      expect(callback.mock.calls[0][0]).not.toBeNull();
      expect(cleanup).not.toHaveBeenCalled();

      view.unmount();

      expect(cleanup).toHaveBeenCalledTimes(1);
      expect(callback).toHaveBeenCalledTimes(1);
    });

    it('calls a callback ref that returns nothing with null on detach', () => {
      const callback = jest.fn((input: Input | null) => {
        void input;
      });
      const view = render(createComponent(<EditText ref={callback} />));

      view.unmount();

      expect(callback).toHaveBeenCalledTimes(2);
      expect(callback.mock.calls[1][0]).toBeNull();
    });

    it('cleans the old callback ref up when the ref changes', () => {
      const cleanup = jest.fn();
      const first = jest.fn((input: Input | null) => {
        void input;

        return cleanup;
      });
      const second = jest.fn((input: Input | null) => {
        void input;
      });
      const view = render(createComponent(<EditText ref={first} />));

      view.rerender(createComponent(<EditText ref={second} />));

      expect(cleanup).toHaveBeenCalledTimes(1);
      expect(first).toHaveBeenCalledTimes(1);
      expect(second).toHaveBeenCalledTimes(1);
      expect(second.mock.calls[0][0]).not.toBeNull();

      view.rerender(createComponent(<EditText />));

      expect(second).toHaveBeenCalledTimes(2);
      expect(second.mock.calls[1][0]).toBeNull();
    });

    it('moves the input from one `inputRef` to the next', () => {
      const first = createRef<Input>();
      const second = createRef<Input>();
      const cleanup = jest.fn();
      const callback = (): (() => void) => cleanup;
      const view = render(
        createComponent(<EditText inputRef={first} ref={callback} />),
      );
      const input = first.current;

      expect(input).not.toBeNull();

      view.rerender(
        createComponent(<EditText inputRef={second} ref={callback} />),
      );

      expect(first.current).toBeNull();
      expect(second.current).toBe(input);
      // The forwarded ref is attached again with the new `inputRef`.
      expect(cleanup).toHaveBeenCalledTimes(1);

      view.unmount();

      expect(second.current).toBeNull();
      expect(cleanup).toHaveBeenCalledTimes(2);
    });
  });

  describe('status', () => {
    it('ranks focused above hovered in the status and in the color', () => {
      const label = jest.fn((status: string): ReactElement => (
        <Text>{`label ${status}`}</Text>
      ));

      testingLib = render(
        Component({
          testID: 'INPUT_TEST',
          label,
          colors: {focused: 'purple', hovered: 'orange'},
        }),
      );

      fireEvent(testingLib.getByTestId('edit-text'), 'pointerEnter');
      expect(testingLib.getByText('label hovered')).toBeTruthy();
      expect(testingLib.getByTestId('INPUT_TEST')).toHaveStyle({
        color: 'orange',
      });

      fireEvent(testingLib.getByTestId('INPUT_TEST'), 'focus');
      expect(testingLib.getByText('label focused')).toBeTruthy();
      expect(testingLib.getByTestId('INPUT_TEST')).toHaveStyle({
        color: 'purple',
      });
    });
  });

  describe('resting colors', () => {
    it('draws typed text in the text color and keeps the label in the resting color', () => {
      testingLib = render(
        Component({
          testID: 'INPUT_TEST',
          label: 'label text',
          value: 'typed',
        }),
      );

      expect(testingLib.getByTestId('INPUT_TEST')).toHaveStyle({
        color: light.text.basic,
      });
      expect(testingLib.getByTestId('INPUT_TEST')).toHaveProp(
        'placeholderTextColor',
        light.text.placeholder,
      );
      expect(testingLib.getByText('label text')).toHaveStyle({
        color: light.text.placeholder,
      });
    });

    it('reads `colors.basic` for typed text at rest', () => {
      testingLib = render(
        Component({
          testID: 'INPUT_TEST',
          label: 'label text',
          value: 'typed',
          colors: {basic: 'blue', placeholder: 'green'},
        }),
      );

      expect(testingLib.getByTestId('INPUT_TEST')).toHaveStyle({color: 'blue'});
      expect(testingLib.getByText('label text')).toHaveStyle({color: 'green'});
    });
  });

  describe('label element', () => {
    it('stays mounted when the field gains and loses the focus', () => {
      const mounted = jest.fn();
      const Label = ({status}: {status: string}): ReactElement => {
        useEffect(() => {
          mounted();
        }, []);

        return <Text>{status}</Text>;
      };

      testingLib = render(
        Component({
          label: (status) => <Label status={status} />,
          testID: 'input',
        }),
      );

      fireEvent(testingLib.getByTestId('input'), 'focus');
      expect(testingLib.getByText('focused')).toBeTruthy();
      fireEvent(testingLib.getByTestId('input'), 'blur');
      expect(testingLib.getByText('basic')).toBeTruthy();

      expect(mounted).toHaveBeenCalledTimes(1);
    });
  });

  describe('required and invalid on the web', () => {
    it('marks the input required and invalid', () => {
      testingLib = render(
        Component({testID: 'INPUT_TEST', required: true, error: 'Too short'}),
      );

      const input = testingLib.getByTestId('INPUT_TEST');

      expect(input).toHaveProp('aria-required', true);
      expect(input).toHaveProp('aria-invalid', true);
    });

    it('reports neither on a plain field', () => {
      testingLib = render(Component({testID: 'INPUT_TEST'}));

      const input = testingLib.getByTestId('INPUT_TEST');

      expect(input).toHaveProp('aria-required', false);
      expect(input).toHaveProp('aria-invalid', false);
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
      // The input shrinks with its box and clips a long placeholder, which
      // Safari otherwise paints past the border.
      expect(StyleSheet.flatten(input.props.style)).toMatchObject({
        minWidth: 0,
        overflow: 'hidden',
      });
    });

    it('lets a multiline field scroll its text', () => {
      testingLib = render(
        Component({
          testID: 'INPUT_TEST',
          multiline: true,
        }),
      );

      const style = StyleSheet.flatten(
        testingLib.getByTestId('INPUT_TEST').props.style,
      );
      expect(style.minWidth).toBe(0);
      expect(style.overflow).not.toBe('hidden');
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

    it('hides the counter with `hideCounter` and keeps the limit', () => {
      testingLib = render(
        Component({
          testID: 'INPUT_TEST',
          value: 'text123',
          maxLength: 100,
          hideCounter: true,
        }),
      );

      expect(testingLib.queryByText('7/100')).toBeNull();
      expect(testingLib.getByTestId('INPUT_TEST')).toHaveProp('maxLength', 100);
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

        fireEvent(input, 'focus');
        fireEvent(input, 'blur');

        // Back at rest, the typed text is not drawn in the placeholder color.
        expect(input).toHaveStyle({color: light.text.basic});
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
      // This file runs as the web, where the input clips its text.
      expect(style.overflow).toBe('hidden');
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
