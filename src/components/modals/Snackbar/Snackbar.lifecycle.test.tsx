import '@testing-library/jest-native/extend-expect';

import React, {type ReactElement} from 'react';
import {StyleSheet, View} from 'react-native';
import {act, fireEvent, render} from '@testing-library/react-native';

import {createComponent} from '../../../../test/testUtils';
import Snackbar, {
  SnackbarTimer,
  type SnackbarContext,
  type SnackbarOptions,
} from './Snackbar';
import {light} from '../../../utils/colors';

const FADE_MS = 200;

function renderSnackbar(): {
  view: ReturnType<typeof render>;
  snackbar: React.RefObject<SnackbarContext | null>;
} {
  const snackbar = React.createRef<SnackbarContext>();
  const view = render(createComponent(<Snackbar ref={snackbar} />));

  return {view, snackbar};
}

describe('[Snackbar] action', () => {
  it('calls onActionPress when the action is pressed, then closes', () => {
    const {view, snackbar} = renderSnackbar();
    const closedWhenCalled: boolean[] = [];
    const onActionPress = jest.fn(() => {
      // The snackbar is still open while the callback runs.
      closedWhenCalled.push(view.queryByText('Item removed') === null);
    });

    act(() =>
      snackbar.current?.open({
        actionText: 'Undo',
        onActionPress,
        text: 'Item removed',
        timer: 10000,
      }),
    );
    fireEvent.press(view.getByRole('button', {name: 'Undo'}));

    expect(onActionPress).toHaveBeenCalledTimes(1);
    expect(closedWhenCalled).toEqual([false]);

    act(() => jest.advanceTimersByTime(FADE_MS + 50));
    expect(view.queryByTestId('snackbar-overlay')).toBeNull();
  });

  it('acts once when the action is pressed again during the fade', () => {
    const {view, snackbar} = renderSnackbar();
    const onActionPress = jest.fn();

    act(() =>
      snackbar.current?.open({
        actionText: 'Undo',
        onActionPress,
        text: 'Item removed',
        timer: 10000,
      }),
    );
    fireEvent.press(view.getByRole('button', {name: 'Undo'}));
    // The surface is still mounted while it fades out.
    fireEvent.press(view.getByRole('button', {name: 'Undo'}));

    expect(onActionPress).toHaveBeenCalledTimes(1);
  });

  it('closes on the action without a callback', () => {
    const {view, snackbar} = renderSnackbar();

    act(() =>
      snackbar.current?.open({
        actionText: 'OK',
        text: 'Item removed',
        timer: 10000,
      }),
    );
    fireEvent.press(view.getByRole('button', {name: 'OK'}));
    act(() => jest.advanceTimersByTime(FADE_MS + 50));

    expect(view.queryByTestId('snackbar-overlay')).toBeNull();
  });

  it('leaves open the message that onActionPress shows', () => {
    const {view, snackbar} = renderSnackbar();

    act(() =>
      snackbar.current?.open({
        actionText: 'Undo',
        onActionPress: () =>
          snackbar.current?.open({text: 'Restored', timer: 1000}),
        text: 'Item removed',
        timer: 10000,
      }),
    );
    fireEvent.press(view.getByRole('button', {name: 'Undo'}));

    // Long enough for a closed snackbar to fade out and unmount.
    act(() => jest.advanceTimersByTime(FADE_MS + 50));
    expect(view.getByText('Restored')).toBeTruthy();
    expect(view.queryByText('Item removed')).toBeNull();

    // The new message still closes on its own timer.
    act(() => jest.advanceTimersByTime(1000 - FADE_MS - 50));
    act(() => jest.advanceTimersByTime(FADE_MS + 50));
    expect(view.queryByTestId('snackbar-overlay')).toBeNull();
  });

  it('closes when onActionPress opens a call without a message', () => {
    const {view, snackbar} = renderSnackbar();

    act(() =>
      snackbar.current?.open({
        actionText: 'Undo',
        // Not a new message: `open()` ignores it.
        onActionPress: () => snackbar.current?.open({}),
        text: 'Item removed',
        timer: 10000,
      }),
    );
    fireEvent.press(view.getByRole('button', {name: 'Undo'}));

    act(() => jest.advanceTimersByTime(FADE_MS + 50));
    expect(view.queryByTestId('snackbar-overlay')).toBeNull();
  });

  it('names the X button with closeAccessibilityLabel', () => {
    const {view, snackbar} = renderSnackbar();

    act(() =>
      snackbar.current?.open({
        closeAccessibilityLabel: '알림 닫기',
        text: '저장했습니다',
        timer: 10000,
      }),
    );

    expect(view.getByRole('button', {name: '알림 닫기'})).toBeTruthy();
    expect(
      view.queryByRole('button', {name: 'Dismiss notification'}),
    ).toBeNull();
  });

  it('does not call onActionPress from the X button', () => {
    const {view, snackbar} = renderSnackbar();
    const onActionPress = jest.fn();

    act(() =>
      snackbar.current?.open({onActionPress, text: 'Saved', timer: 10000}),
    );
    fireEvent.press(view.getByRole('button', {name: 'Dismiss notification'}));

    expect(onActionPress).not.toHaveBeenCalled();
  });
});

describe('[Snackbar] closing', () => {
  it('keeps its text and its color while it fades out', () => {
    const {view, snackbar} = renderSnackbar();

    act(() =>
      snackbar.current?.open({color: 'danger', text: 'Failed', timer: 10000}),
    );
    act(() => snackbar.current?.close());

    expect(view.getByText('Failed')).toBeTruthy();
    expect(
      StyleSheet.flatten(view.getByTestId('snackbar-container').props.style)
        .backgroundColor,
    ).toBe(light.button.danger.bg);

    act(() => jest.advanceTimersByTime(FADE_MS + 50));
    expect(view.queryByText('Failed')).toBeNull();
  });

  it('keeps its content when the timer closes it', () => {
    const {view, snackbar} = renderSnackbar();

    act(() => snackbar.current?.open({text: 'Saved', timer: 1000}));
    act(() => jest.advanceTimersByTime(1000));

    expect(view.getByText('Saved')).toBeTruthy();

    act(() => jest.advanceTimersByTime(FADE_MS + 50));
    expect(view.queryByText('Saved')).toBeNull();
  });
});

describe('[Snackbar] timer', () => {
  const TwoSnackbars = ({
    first,
    second,
  }: {
    first: React.RefObject<SnackbarContext | null>;
    second: React.RefObject<SnackbarContext | null>;
  }): ReactElement =>
    createComponent(
      <View>
        <Snackbar ref={first} />
        <Snackbar ref={second} />
      </View>,
    );

  // `setTimeout` runs at once for a delay it cannot hold.
  it.each([Infinity, 2 ** 31])('stays open with a timer of %p', (timer) => {
    const {view, snackbar} = renderSnackbar();

    act(() => snackbar.current?.open({text: 'Offline', timer}));
    act(() => jest.advanceTimersByTime(60_000));
    act(() => jest.advanceTimersByTime(FADE_MS + 50));

    expect(view.getByText('Offline')).toBeTruthy();

    act(() => snackbar.current?.close());
    act(() => jest.advanceTimersByTime(FADE_MS + 50));

    expect(view.queryByText('Offline')).toBeNull();
  });

  it('runs one timer for each snackbar', () => {
    const first = React.createRef<SnackbarContext>();
    const second = React.createRef<SnackbarContext>();
    const view = render(<TwoSnackbars first={first} second={second} />);

    act(() => first.current?.open({text: 'First', timer: 1000}));
    // Opening another snackbar must not cancel the timer of the first.
    act(() => second.current?.open({text: 'Second', timer: 10000}));
    act(() => jest.advanceTimersByTime(1000));
    act(() => jest.advanceTimersByTime(FADE_MS + 50));

    expect(view.queryByText('First')).toBeNull();
    expect(view.getByText('Second')).toBeTruthy();
  });

  // No other timer in the tree waits this long.
  const OWN_TIMER_MS = 12345;

  const ownTimerId = (setTimer: jest.SpyInstance): unknown =>
    setTimer.mock.results[
      setTimer.mock.calls.findIndex((call) => call[1] === OWN_TIMER_MS)
    ]?.value;

  it('clears its timer when it is closed', () => {
    const setTimer = jest.spyOn(globalThis, 'setTimeout');
    const clearTimer = jest.spyOn(globalThis, 'clearTimeout');
    const {snackbar} = renderSnackbar();

    act(() => snackbar.current?.open({text: 'Saved', timer: OWN_TIMER_MS}));
    const id = ownTimerId(setTimer);
    expect(id).toBeDefined();
    clearTimer.mockClear();

    act(() => snackbar.current?.close());

    expect(clearTimer).toHaveBeenCalledWith(id);
    jest.restoreAllMocks();
  });

  it('clears its timer when it unmounts', () => {
    const setTimer = jest.spyOn(globalThis, 'setTimeout');
    const clearTimer = jest.spyOn(globalThis, 'clearTimeout');
    const {view, snackbar} = renderSnackbar();

    act(() => snackbar.current?.open({text: 'Saved', timer: OWN_TIMER_MS}));
    const id = ownTimerId(setTimer);
    expect(id).toBeDefined();
    clearTimer.mockClear();

    view.unmount();

    expect(clearTimer).toHaveBeenCalledWith(id);
    jest.restoreAllMocks();
  });

  it('restarts the timer when it is opened again', () => {
    const {view, snackbar} = renderSnackbar();

    act(() => snackbar.current?.open({text: 'First', timer: 1000}));
    act(() => jest.advanceTimersByTime(800));
    act(() => snackbar.current?.open({text: 'Second', timer: 1000}));
    act(() => jest.advanceTimersByTime(800));

    expect(view.getByText('Second')).toBeTruthy();
  });

  it('exports the timer presets with the component', () => {
    expect(SnackbarTimer.SHORT).toBe(2000);
    expect(SnackbarTimer.LONG).toBe(3500);
  });
});

describe('[Snackbar] open without a message', () => {
  // What a JavaScript caller, or a cast, can still pass.
  const openWith = (
    snackbar: React.RefObject<SnackbarContext | null>,
    options?: Partial<SnackbarOptions>,
  ): void => {
    (
      snackbar.current?.open as
        ((snackbarOptions?: Partial<SnackbarOptions>) => void) | undefined
    )?.(options);
  };

  it('shows nothing for a call with no options or no text', () => {
    const {view, snackbar} = renderSnackbar();

    act(() => openWith(snackbar));
    expect(view.queryByTestId('snackbar-overlay')).toBeNull();

    act(() => openWith(snackbar, {color: 'danger'}));
    expect(view.queryByTestId('snackbar-overlay')).toBeNull();
  });

  it('does not bring back the previous message', () => {
    const {view, snackbar} = renderSnackbar();

    act(() => snackbar.current?.open({text: 'Saved', timer: 1000}));
    act(() => jest.advanceTimersByTime(1000));
    act(() => jest.advanceTimersByTime(FADE_MS + 50));
    expect(view.queryByText('Saved')).toBeNull();

    act(() => openWith(snackbar));
    expect(view.queryByText('Saved')).toBeNull();
    expect(view.queryByTestId('snackbar-overlay')).toBeNull();
  });

  it('leaves an open snackbar and its timer alone', () => {
    const {view, snackbar} = renderSnackbar();

    act(() => snackbar.current?.open({text: 'Saved', timer: 1000}));
    act(() => jest.advanceTimersByTime(800));
    act(() => openWith(snackbar));
    expect(view.getByText('Saved')).toBeTruthy();

    // The timer of the first call still closes it on time.
    act(() => jest.advanceTimersByTime(200));
    act(() => jest.advanceTimersByTime(FADE_MS + 50));

    expect(view.queryByText('Saved')).toBeNull();
  });
});
