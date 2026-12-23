import React, {type ReactElement} from 'react';
import {
  AccessibilityInfo,
  Modal,
  Platform,
  StyleSheet,
  Text,
} from 'react-native';
import {act, fireEvent, render, screen} from '@testing-library/react-native';
import {
  SafeAreaInsetsContext,
  type Metrics,
} from 'react-native-safe-area-context';

import {createComponent} from '../../../../test/testUtils';
import {light} from '../../../utils/colors';
import {BottomSheet, type BottomSheetProps} from './BottomSheet';
import {shouldDismissSheet} from './utils';

// What the screen itself reported at launch. Jest has no native side to ask.
const mockScreen: {metrics: Metrics | null} = {metrics: null};

jest.mock('react-native-safe-area-context', () =>
  // A getter, read at render time: the factory itself runs before the
  // variable above exists.
  Object.defineProperty(
    {...jest.requireActual('react-native-safe-area-context')},
    'initialWindowMetrics',
    {get: () => mockScreen.metrics},
  ),
);

const Component = (props?: Partial<BottomSheetProps>): ReactElement =>
  createComponent(
    <BottomSheet onDismiss={jest.fn()} visible {...props}>
      <Text>Sheet content</Text>
    </BottomSheet>,
  );

// VoiceOver, and so the test queries, hide what is outside a modal view.
const closeArea = (): ReturnType<typeof screen.getByTestId> =>
  screen.getByTestId('bottom-sheet-backdrop', {includeHiddenElements: true});

const sheetStyle = (): Record<string, unknown> =>
  StyleSheet.flatten(screen.getByTestId('bottom-sheet-sheet').props.style);

// What PanResponder reads from a responder event for one finger dragged by dy.
const drag = (dy: number, elapsed = 1000): Record<string, unknown> => ({
  nativeEvent: {touches: [{pageY: dy}]},
  touchHistory: {
    indexOfSingleActiveTouch: 0,
    mostRecentTimeStamp: elapsed,
    numberActiveTouches: 1,
    touchBank: [
      {
        touchActive: true,
        startPageX: 0,
        startPageY: 0,
        startTimeStamp: 0,
        currentPageX: 0,
        currentPageY: dy,
        currentTimeStamp: elapsed,
        previousPageX: 0,
        previousPageY: 0,
        previousTimeStamp: 0,
      },
    ],
  },
});

const dragHandle = (dy: number): void => {
  const {props} = screen.getByTestId('bottom-sheet-handle');

  // Inside a native Modal the handle only gets the drag if it claims the
  // touch at the start.
  expect(props.onStartShouldSetResponder(drag(0, 0))).toBe(true);
  props.onResponderGrant(drag(0, 0));
  props.onResponderMove(drag(dy));
  props.onResponderRelease(drag(dy));
};

describe('[BottomSheet]', () => {
  beforeEach(() => {
    mockScreen.metrics = null;
    jest.useFakeTimers();
    jest
      .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
      .mockResolvedValue(false);
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  describe('shouldDismissSheet', () => {
    it.each([
      [50, 0, 400, false],
      [130, 0, 400, true],
      [20, 1.2, 400, true],
      [0, 0, 400, false],
    ])('dy %i at %p over a %i sheet: %p', (dy, vy, height, expected) => {
      expect(shouldDismissSheet(dy, vy, height)).toBe(expected);
    });
  });

  describe('visibility', () => {
    it('renders nothing while hidden', () => {
      render(Component({visible: false}));

      expect(screen.queryByText('Sheet content')).toBeNull();
    });

    it('shows its children when visible', () => {
      render(Component());

      expect(screen.getByText('Sheet content')).toBeTruthy();
    });

    it('stays mounted while it slides out, then unmounts', () => {
      render(Component());

      screen.rerender(Component({visible: false}));
      expect(screen.getByText('Sheet content')).toBeTruthy();

      act(() => {
        jest.advanceTimersByTime(1000);
      });
      expect(screen.queryByText('Sheet content')).toBeNull();
    });

    it('opens again after it was closed', () => {
      render(Component());
      screen.rerender(Component({visible: false}));
      act(() => {
        jest.advanceTimersByTime(1000);
      });

      screen.rerender(Component({visible: true}));

      expect(screen.getByText('Sheet content')).toBeTruthy();
    });

    it('closes at once when the system asks to reduce motion', async () => {
      jest
        .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
        .mockResolvedValue(true);

      render(Component());
      await act(async () => {});
      screen.rerender(Component({visible: false}));

      expect(screen.queryByText('Sheet content')).toBeNull();
    });
  });

  describe('dismissing', () => {
    it('asks to close when the area outside is pressed', () => {
      const onDismiss = jest.fn();

      render(Component({onDismiss}));
      fireEvent.press(closeArea());

      expect(onDismiss).toHaveBeenCalledTimes(1);
    });

    it('asks to close on the VoiceOver escape gesture', () => {
      const onDismiss = jest.fn();

      render(Component({onDismiss}));
      fireEvent(
        screen.getByTestId('bottom-sheet-sheet'),
        'accessibilityEscape',
      );

      expect(onDismiss).toHaveBeenCalledTimes(1);
    });

    it('asks to close on the back button or Escape', () => {
      const onDismiss = jest.fn();

      render(Component({onDismiss}));
      screen.UNSAFE_getByType(Modal).props.onRequestClose();

      expect(onDismiss).toHaveBeenCalledTimes(1);
    });

    it('asks to close after a long drag down on the handle', () => {
      const onDismiss = jest.fn();

      render(Component({onDismiss}));
      fireEvent(screen.getByTestId('bottom-sheet-sheet'), 'layout', {
        nativeEvent: {layout: {height: 400, width: 390, x: 0, y: 0}},
      });
      dragHandle(200);

      expect(onDismiss).toHaveBeenCalledTimes(1);
    });

    it('springs back after a short drag', () => {
      const onDismiss = jest.fn();

      render(Component({onDismiss}));
      fireEvent(screen.getByTestId('bottom-sheet-sheet'), 'layout', {
        nativeEvent: {layout: {height: 400, width: 390, x: 0, y: 0}},
      });
      dragHandle(40);

      expect(onDismiss).not.toHaveBeenCalled();
    });

    /** Values on the native driver never reach the rendered style in Jest. */
    const driveInJavaScript = (): void => {
      jest.replaceProperty(Platform, 'OS', 'web');
    };

    /** How far down the sheet is drawn, once every animation has ended. */
    const offset = (): unknown => {
      act(() => {
        jest.advanceTimersByTime(2000);
      });

      const {transform} = sheetStyle() as {
        transform: {translateY: unknown}[];
      };

      return transform[0].translateY;
    };

    it('comes back up when a drag asks to close and the app keeps it open', () => {
      // An app that asks "Discard your changes?" first.
      const onDismiss = jest.fn();

      driveInJavaScript();
      render(Component({onDismiss}));
      act(() => dragHandle(600));

      expect(onDismiss).toHaveBeenCalledTimes(1);
      expect(offset()).toBe(0);
    });

    it('opens in place when it is shown again while a dragged sheet closes', () => {
      driveInJavaScript();
      render(Component());
      act(() => dragHandle(600));
      screen.rerender(Component({visible: false}));
      act(() => {
        jest.advanceTimersByTime(50);
      });
      screen.rerender(Component({visible: true}));

      expect(offset()).toBe(0);
    });

    it('ignores every gesture when it is not dismissible', () => {
      const onDismiss = jest.fn();

      render(Component({onDismiss, dismissible: false}));
      fireEvent.press(closeArea());
      screen.UNSAFE_getByType(Modal).props.onRequestClose();
      fireEvent(
        screen.getByTestId('bottom-sheet-sheet'),
        'accessibilityEscape',
      );

      expect(onDismiss).not.toHaveBeenCalled();
      const handle = screen.getByTestId('bottom-sheet-handle').props;

      expect(handle.onStartShouldSetResponder(drag(0, 0))).toBe(false);
      expect(handle.onMoveShouldSetResponder(drag(200))).toBe(false);
      expect(closeArea().props.accessible).toBe(false);
    });

    it('leaves no button outside when it is not dismissible', () => {
      render(Component({dismissible: false}));

      expect(closeArea().props).toMatchObject({
        accessible: false,
        'aria-hidden': true,
        importantForAccessibility: 'no',
      });
      expect(closeArea().props.accessibilityRole).toBeUndefined();
      expect(closeArea().props.accessibilityLabel).toBeUndefined();
      expect(closeArea().props.onPress).toBeUndefined();
      expect(screen.queryByRole('button', {name: 'Close'})).toBeNull();
    });
  });

  describe('appearance', () => {
    it('uses the page background and leaves room for the home indicator', () => {
      render(
        createComponent(
          <SafeAreaInsetsContext.Provider
            value={{top: 47, right: 0, bottom: 34, left: 0}}
          >
            <BottomSheet onDismiss={jest.fn()} visible />
          </SafeAreaInsetsContext.Provider>,
        ),
      );

      expect(sheetStyle()).toMatchObject({
        backgroundColor: light.bg.basic,
        paddingBottom: 50,
      });
    });

    it('keeps the screen inset when the nearest provider stops above the home indicator', () => {
      mockScreen.metrics = {
        frame: {x: 0, y: 0, width: 390, height: 844},
        insets: {top: 47, right: 0, bottom: 34, left: 0},
      };

      render(
        createComponent(
          <SafeAreaInsetsContext.Provider
            value={{top: 0, right: 0, bottom: 0, left: 0}}
          >
            <BottomSheet onDismiss={jest.fn()} visible />
          </SafeAreaInsetsContext.Provider>,
        ),
      );

      expect(sheetStyle().paddingBottom).toBe(50);
    });

    it('works without a safe area provider', () => {
      render(Component());

      expect(sheetStyle().paddingBottom).toBe(16);
    });

    it('can hide the handle', () => {
      render(Component({showHandle: false}));

      expect(screen.queryByTestId('bottom-sheet-handle')).toBeNull();
    });
  });

  describe('accessibility', () => {
    it('is a labelled modal dialog', () => {
      render(Component({accessibilityLabel: 'Share options'}));

      expect(screen.getByTestId('bottom-sheet-sheet').props).toMatchObject({
        accessibilityLabel: 'Share options',
        accessibilityViewIsModal: true,
        role: 'dialog',
        'aria-modal': true,
      });
    });

    it('accepts a label for the area that closes it', () => {
      render(Component({closeAccessibilityLabel: 'Dismiss sharing'}));

      expect(closeArea().props).toMatchObject({
        accessible: true,
        accessibilityRole: 'button',
        accessibilityLabel: 'Dismiss sharing',
      });
    });
  });
});
