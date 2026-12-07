import '@testing-library/jest-native/extend-expect';

import {readdirSync, readFileSync} from 'node:fs';
import {join} from 'node:path';
import React, {type ReactElement, useRef} from 'react';
import {
  AccessibilityInfo,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import type {RenderAPI} from '@testing-library/react-native';
import {act, fireEvent, render, waitFor} from '@testing-library/react-native';
import {SafeAreaInsetsContext} from 'react-native-safe-area-context';

import {createComponent} from '../../../../test/testUtils';
import Snackbar, {type SnackbarContext} from './Snackbar';
import {type ThemeType} from '../../../providers/ThemeProvider';

let testingLib: RenderAPI;

const TestComponent = ({themeType}: {themeType?: ThemeType}): ReactElement => {
  const snackbarRef = useRef<SnackbarContext>(null);

  return createComponent(<Snackbar ref={snackbarRef} />, themeType);
};

describe('[Snackbar]', () => {
  it('should render without crashing and mount nothing while hidden', () => {
    testingLib = render(<TestComponent />);

    // Only the test wrapper (GestureHandlerRootView) is mounted.
    expect(
      (testingLib.toJSON() as {children: unknown} | null)?.children,
    ).toBeNull();
  });

  describe('Size prop', () => {
    it('should accept small size', async () => {
      const TestWithSize = (): ReactElement => {
        const snackbarRef = useRef<SnackbarContext>(null);

        React.useEffect(() => {
          snackbarRef.current?.open({
            text: 'Test message',
            size: 'small',
            timer: 10000,
          });
        }, []);

        return createComponent(<Snackbar ref={snackbarRef} />);
      };

      testingLib = render(<TestWithSize />);

      await waitFor(() => {
        expect(testingLib.getByText('Test message')).toBeTruthy();
      });
    });

    it('should accept medium size', async () => {
      const TestWithSize = (): ReactElement => {
        const snackbarRef = useRef<SnackbarContext>(null);

        React.useEffect(() => {
          snackbarRef.current?.open({
            text: 'Test message',
            size: 'medium',
            timer: 10000,
          });
        }, []);

        return createComponent(<Snackbar ref={snackbarRef} />);
      };

      testingLib = render(<TestWithSize />);

      await waitFor(() => {
        expect(testingLib.getByText('Test message')).toBeTruthy();
      });
    });

    it('should accept large size', async () => {
      const TestWithSize = (): ReactElement => {
        const snackbarRef = useRef<SnackbarContext>(null);

        React.useEffect(() => {
          snackbarRef.current?.open({
            text: 'Test message',
            size: 'large',
            timer: 10000,
          });
        }, []);

        return createComponent(<Snackbar ref={snackbarRef} />);
      };

      testingLib = render(<TestWithSize />);

      await waitFor(() => {
        expect(testingLib.getByText('Test message')).toBeTruthy();
      });
    });

    it('should accept custom numeric size', async () => {
      const TestWithSize = (): ReactElement => {
        const snackbarRef = useRef<SnackbarContext>(null);

        React.useEffect(() => {
          snackbarRef.current?.open({
            text: 'Test message',
            size: 18,
            timer: 10000,
          });
        }, []);

        return createComponent(<Snackbar ref={snackbarRef} />);
      };

      testingLib = render(<TestWithSize />);

      await waitFor(() => {
        expect(testingLib.getByText('Test message')).toBeTruthy();
      });
    });

    it('should default to medium size when size is not specified', async () => {
      const TestWithoutSize = (): ReactElement => {
        const snackbarRef = useRef<SnackbarContext>(null);

        React.useEffect(() => {
          snackbarRef.current?.open({
            text: 'Test message',
            timer: 10000,
          });
        }, []);

        return createComponent(<Snackbar ref={snackbarRef} />);
      };

      testingLib = render(<TestWithoutSize />);

      await waitFor(() => {
        expect(testingLib.getByText('Test message')).toBeTruthy();
      });
    });
  });

  describe('Content rendering', () => {
    it('should render text message', async () => {
      const TestWithText = (): ReactElement => {
        const snackbarRef = useRef<SnackbarContext>(null);

        React.useEffect(() => {
          snackbarRef.current?.open({
            text: 'Snackbar message content',
            size: 'medium',
            timer: 10000,
          });
        }, []);

        return createComponent(<Snackbar ref={snackbarRef} />);
      };

      testingLib = render(<TestWithText />);

      await waitFor(() => {
        expect(testingLib.getByText('Snackbar message content')).toBeTruthy();
        expect(
          testingLib.getByTestId('snackbar-container').props,
        ).toMatchObject({
          accessibilityLabel: 'Snackbar message content',
          accessibilityRole: 'alert',
        });
        expect(
          testingLib.getByRole('button', {name: 'Dismiss notification'}),
        ).toBeTruthy();
      });
    });

    it('should render with action text', async () => {
      const TestWithAction = (): ReactElement => {
        const snackbarRef = useRef<SnackbarContext>(null);

        React.useEffect(() => {
          snackbarRef.current?.open({
            text: 'Action test',
            actionText: 'Undo',
            size: 'medium',
            timer: 10000,
          });
        }, []);

        return createComponent(<Snackbar ref={snackbarRef} />);
      };

      testingLib = render(<TestWithAction />);

      await waitFor(() => {
        expect(testingLib.getByText('Action test')).toBeTruthy();
        expect(testingLib.getByText('Undo')).toBeTruthy();
      });
    });
  });

  describe('Color variants', () => {
    it('should render with primary color', async () => {
      const TestWithColor = (): ReactElement => {
        const snackbarRef = useRef<SnackbarContext>(null);

        React.useEffect(() => {
          snackbarRef.current?.open({
            text: 'Primary color',
            color: 'primary',
            size: 'medium',
            timer: 10000,
          });
        }, []);

        return createComponent(<Snackbar ref={snackbarRef} />);
      };

      testingLib = render(<TestWithColor />);

      await waitFor(() => {
        expect(testingLib.getByText('Primary color')).toBeTruthy();
      });
    });

    it('should render with danger color', async () => {
      const TestWithColor = (): ReactElement => {
        const snackbarRef = useRef<SnackbarContext>(null);

        React.useEffect(() => {
          snackbarRef.current?.open({
            text: 'Danger color',
            color: 'danger',
            size: 'medium',
            timer: 10000,
          });
        }, []);

        return createComponent(<Snackbar ref={snackbarRef} />);
      };

      testingLib = render(<TestWithColor />);

      await waitFor(() => {
        expect(testingLib.getByText('Danger color')).toBeTruthy();
      });
    });

    it('should render with info color', async () => {
      const TestWithColor = (): ReactElement => {
        const snackbarRef = useRef<SnackbarContext>(null);

        React.useEffect(() => {
          snackbarRef.current?.open({
            text: 'Info color',
            color: 'info',
            size: 'medium',
            timer: 10000,
          });
        }, []);

        return createComponent(<Snackbar ref={snackbarRef} />);
      };

      testingLib = render(<TestWithColor />);

      await waitFor(() => {
        expect(testingLib.getByText('Info color')).toBeTruthy();
      });
    });
  });

  describe('Close functionality', () => {
    it('should close snackbar when close is called', async () => {
      const TestWithClose = (): ReactElement => {
        const snackbarRef = useRef<SnackbarContext>(null);

        React.useEffect(() => {
          snackbarRef.current?.open({
            text: 'Test message',
            size: 'medium',
            timer: 10000,
          });

          setTimeout(() => {
            snackbarRef.current?.close();
          }, 100);
        }, []);

        return createComponent(<Snackbar ref={snackbarRef} />);
      };

      testingLib = render(<TestWithClose />);

      await waitFor(() => {
        expect(testingLib.getByText('Test message')).toBeTruthy();
      });

      await waitFor(
        () => {
          expect(testingLib.queryByText('Test message')).toBeNull();
        },
        {timeout: 500},
      );
    });
  });

  describe('Dark mode', () => {
    it('should render in dark mode', async () => {
      const TestDarkMode = (): ReactElement => {
        const snackbarRef = useRef<SnackbarContext>(null);

        React.useEffect(() => {
          snackbarRef.current?.open({
            text: 'Dark mode message',
            size: 'medium',
            timer: 10000,
          });
        }, []);

        return createComponent(<Snackbar ref={snackbarRef} />, 'dark');
      };

      testingLib = render(<TestDarkMode />);

      await waitFor(() => {
        expect(testingLib.getByText('Dark mode message')).toBeTruthy();
      });
    });
  });

  describe('Screen behind', () => {
    const ScreenWithSnackbar = ({
      onPressBehind,
      snackbarRef,
    }: {
      onPressBehind: () => void;
      snackbarRef: React.RefObject<SnackbarContext | null>;
    }): ReactElement =>
      createComponent(
        <View style={{flex: 1}}>
          <TouchableOpacity onPress={onPressBehind} testID="behind-button">
            <Text>Behind</Text>
          </TouchableOpacity>
          <Snackbar ref={snackbarRef} />
        </View>,
      );

    it('mounts nothing over the screen while hidden', () => {
      const snackbarRef = React.createRef<SnackbarContext>();
      testingLib = render(
        <ScreenWithSnackbar
          onPressBehind={jest.fn()}
          snackbarRef={snackbarRef}
        />,
      );

      expect(testingLib.queryByTestId('snackbar-overlay')).toBeNull();
      expect(testingLib.UNSAFE_queryByType(Modal)).toBeNull();
    });

    it('renders as a touch-transparent overlay instead of a Modal window', () => {
      const snackbarRef = React.createRef<SnackbarContext>();
      testingLib = render(
        <ScreenWithSnackbar
          onPressBehind={jest.fn()}
          snackbarRef={snackbarRef}
        />,
      );

      act(() => snackbarRef.current?.open({text: 'Saved', timer: 10000}));

      expect(testingLib.UNSAFE_queryByType(Modal)).toBeNull();
      const overlay = StyleSheet.flatten(
        testingLib.getByTestId('snackbar-overlay').props.style,
      );
      expect(overlay).toMatchObject({
        position: 'absolute',
        top: 0,
        right: 0,
        bottom: 0,
        left: 0,
        pointerEvents: 'box-none',
      });
      const row = testingLib.getByTestId('snackbar-row');
      expect(StyleSheet.flatten(row.props.style)).toMatchObject({
        pointerEvents: 'box-none',
      });
      expect(
        StyleSheet.flatten(
          testingLib.getByTestId('snackbar-container').props.style,
        )?.pointerEvents,
      ).toBeUndefined();
    });

    it('keeps the surface clear of the safe-area insets', () => {
      const snackbarRef = React.createRef<SnackbarContext>();
      testingLib = render(
        <SafeAreaInsetsContext.Provider
          value={{top: 40, right: 8, bottom: 48, left: 12}}
        >
          <ScreenWithSnackbar
            onPressBehind={jest.fn()}
            snackbarRef={snackbarRef}
          />
        </SafeAreaInsetsContext.Provider>,
      );

      act(() => snackbarRef.current?.open({text: 'Saved', timer: 10000}));

      expect(
        StyleSheet.flatten(
          testingLib.getByTestId('snackbar-overlay').props.style,
        ),
      ).toMatchObject({paddingBottom: 48, paddingLeft: 12, paddingRight: 8});
      // A SafeAreaView surface would add the top inset to a surface at the
      // bottom of the window.
      expect(testingLib.getByTestId('snackbar-container').type).toBe('View');
    });

    it('never relies on StyleSheet.absoluteFillObject, which React Native 0.88 removed', () => {
      const src = join(__dirname, '../../..');
      const users = readdirSync(src, {recursive: true, encoding: 'utf8'})
        .filter((file) => /\.tsx?$/.test(file) && !file.includes('.test.'))
        .filter((file) =>
          readFileSync(join(src, file), 'utf8').includes(
            'StyleSheet.absoluteFillObject',
          ),
        );

      expect(users).toEqual([]);
    });

    it('keeps the screen behind and the snackbar action pressable together', () => {
      const snackbarRef = React.createRef<SnackbarContext>();
      const onPressBehind = jest.fn();
      testingLib = render(
        <ScreenWithSnackbar
          onPressBehind={onPressBehind}
          snackbarRef={snackbarRef}
        />,
      );

      act(() => snackbarRef.current?.open({text: 'Saved', timer: 10000}));
      fireEvent.press(testingLib.getByTestId('behind-button'));
      expect(onPressBehind).toHaveBeenCalledTimes(1);
      expect(testingLib.getByText('Saved')).toBeTruthy();

      fireEvent.press(
        testingLib.getByRole('button', {name: 'Dismiss notification'}),
      );
      // The overlay fades out before it unmounts.
      expect(testingLib.getByTestId('snackbar-overlay')).toBeTruthy();
      act(() => jest.advanceTimersByTime(500));
      expect(testingLib.queryByText('Saved')).toBeNull();
      expect(testingLib.queryByTestId('snackbar-overlay')).toBeNull();
    });

    it('applies the caller style to the overlay', () => {
      const snackbarRef = React.createRef<SnackbarContext>();
      testingLib = render(
        createComponent(
          <Snackbar ref={snackbarRef} style={{paddingBottom: 24}} />,
        ),
      );

      act(() => snackbarRef.current?.open({text: 'Saved', timer: 10000}));
      expect(
        StyleSheet.flatten(
          testingLib.getByTestId('snackbar-overlay').props.style,
        ),
      ).toMatchObject({paddingBottom: 24, pointerEvents: 'box-none'});
    });

    it('hides itself when its timer elapses', () => {
      const snackbarRef = React.createRef<SnackbarContext>();
      testingLib = render(
        <ScreenWithSnackbar
          onPressBehind={jest.fn()}
          snackbarRef={snackbarRef}
        />,
      );

      act(() => snackbarRef.current?.open({text: 'Saved', timer: 1000}));
      expect(testingLib.getByTestId('snackbar-overlay')).toBeTruthy();
      act(() => jest.advanceTimersByTime(1000));
      act(() => jest.advanceTimersByTime(500));
      expect(testingLib.queryByTestId('snackbar-overlay')).toBeNull();
    });

    it('skips the fade when the system asks for reduced motion', async () => {
      const reduceMotion = jest
        .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
        .mockResolvedValue(true);
      const snackbarRef = React.createRef<SnackbarContext>();
      testingLib = render(
        <ScreenWithSnackbar
          onPressBehind={jest.fn()}
          snackbarRef={snackbarRef}
        />,
      );
      // The setting is read when the snackbar mounts.
      await act(async () => {});

      act(() => snackbarRef.current?.open({text: 'Saved', timer: 10000}));
      act(() => snackbarRef.current?.close());
      act(() => jest.advanceTimersByTime(50));
      expect(testingLib.queryByTestId('snackbar-overlay')).toBeNull();
      reduceMotion.mockRestore();
    });

    it('does not load Reanimated, which every app would then pay for', () => {
      const source = readFileSync(join(__dirname, 'Snackbar.tsx'), 'utf8');

      expect(source).not.toContain('react-native-reanimated');
    });
  });
});
