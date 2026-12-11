import React from 'react';
import {
  AccessibilityInfo,
  Keyboard,
  Platform,
  StyleSheet,
  Text,
  type KeyboardEvent,
} from 'react-native';
import {act, render, screen} from '@testing-library/react-native';

import {createComponent} from '../../../../test/testUtils';
import {BottomSheet} from './BottomSheet';

// The methods React Native's Jest setup puts on host components. Since
// React Native 0.88 the setup lives in @react-native/jest-preset.

const mockNativeMethodsModule = require('@react-native/jest-preset/jest/MockNativeMethods');
const MockNativeMethods: Record<'measureInWindow', jest.Mock> =
  mockNativeMethodsModule.default ?? mockNativeMethodsModule;

type Listener = (event: KeyboardEvent) => void;

const WINDOW = {width: 390, height: 844};

jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => ({...WINDOW, fontScale: 1, scale: 1}),
}));

const keyboardAt = (screenY: number): KeyboardEvent =>
  ({
    duration: 250,
    easing: 'keyboard',
    endCoordinates: {
      height: WINDOW.height - screenY,
      screenX: 0,
      screenY,
      width: WINDOW.width,
    },
  }) as KeyboardEvent;

const styleOf = (testID: string): Record<string, unknown> =>
  StyleSheet.flatten(screen.getByTestId(testID).props.style);

describe('[BottomSheet] keyboard', () => {
  const os = Platform.OS;
  let listeners: Record<string, Listener>;
  let removed: string[];

  beforeEach(() => {
    listeners = {};
    removed = [];
    jest
      .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
      .mockResolvedValue(true);
    jest.spyOn(Keyboard, 'scheduleLayoutAnimation').mockImplementation();
    jest.spyOn(Keyboard, 'addListener').mockImplementation(((
      name: string,
      listener: Listener,
    ) => {
      listeners[name] = listener;

      return {remove: () => removed.push(name)};
    }) as unknown as typeof Keyboard.addListener);
  });

  afterEach(() => {
    Platform.OS = os;
    MockNativeMethods.measureInWindow.mockReset();
    jest.restoreAllMocks();
  });

  // The window as the modal fills it: from `top`, `height` points tall.
  const showSheet = async (
    frame = {top: 0, height: WINDOW.height},
  ): Promise<void> => {
    MockNativeMethods.measureInWindow.mockImplementation(
      (callback: (...rect: number[]) => void) =>
        callback(0, frame.top, WINDOW.width, frame.height),
    );
    render(
      createComponent(
        <BottomSheet onDismiss={jest.fn()} visible>
          <Text>Sheet content</Text>
        </BottomSheet>,
      ),
    );
    await act(async () => {});
  };

  it('sits above the keyboard and takes 90% of the room that is left', async () => {
    Platform.OS = 'ios';
    await showSheet();

    expect(styleOf('bottom-sheet').paddingBottom).toBe(0);
    expect(styleOf('bottom-sheet-sheet').maxHeight).toBeCloseTo(844 * 0.9);

    act(() => listeners.keyboardWillShow(keyboardAt(508)));

    expect(styleOf('bottom-sheet').paddingBottom).toBe(336);
    expect(styleOf('bottom-sheet-sheet').maxHeight).toBeCloseTo(508 * 0.9);
    expect(styleOf('bottom-sheet-sheet').paddingBottom).toBe(16);
    expect(Keyboard.scheduleLayoutAnimation).toHaveBeenCalledTimes(1);

    act(() => listeners.keyboardWillHide(keyboardAt(844)));

    expect(styleOf('bottom-sheet').paddingBottom).toBe(0);
    expect(styleOf('bottom-sheet-sheet').maxHeight).toBeCloseTo(844 * 0.9);
  });

  it('adds nothing in a window the system resized for the keyboard', async () => {
    Platform.OS = 'android';
    // The window already ends where the keyboard starts.
    await showSheet({top: 0, height: 508});

    act(() => listeners.keyboardDidShow(keyboardAt(508)));

    expect(styleOf('bottom-sheet').paddingBottom).toBe(0);
    expect(Keyboard.scheduleLayoutAnimation).not.toHaveBeenCalled();
  });

  it('listens only while it is shown', async () => {
    Platform.OS = 'android';
    await showSheet();

    expect(Object.keys(listeners).sort()).toEqual([
      'keyboardDidHide',
      'keyboardDidShow',
    ]);

    screen.unmount();

    expect(removed.sort()).toEqual(['keyboardDidHide', 'keyboardDidShow']);
  });

  it('does not listen on the web', async () => {
    Platform.OS = 'web';
    await showSheet();

    expect(listeners).toEqual({});
  });
});
