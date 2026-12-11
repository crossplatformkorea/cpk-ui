import {Platform, type GestureResponderEvent} from 'react-native';
import {renderHook} from '@testing-library/react-native';

import {usePressUnderKeyboardDismissal} from './usePressUnderKeyboardDismissal';

const touchAt = (
  x: number,
  y: number,
  timestamp: number,
  fingers = 1,
): GestureResponderEvent =>
  ({
    nativeEvent: {
      pageX: x,
      pageY: y,
      timestamp,
      touches: Array.from({length: fingers}),
    },
  }) as unknown as GestureResponderEvent;

describe('usePressUnderKeyboardDismissal', () => {
  const os = Platform.OS;

  afterEach(() => {
    Platform.OS = os;
  });

  const setup = (press: () => void = jest.fn()) => {
    const {result} = renderHook(() => usePressUnderKeyboardDismissal(press));

    return {press, props: result.current};
  };

  it('presses from a tap the pressable never had', () => {
    const {press, props} = setup();

    props.onTouchStart?.(touchAt(100, 200, 1000));
    props.onTouchEnd?.(touchAt(102, 203, 1120));

    expect(press).toHaveBeenCalledTimes(1);
  });

  it('leaves a tap the pressable had to its own `onPress`', () => {
    const {press, props} = setup();

    props.onTouchStart?.(touchAt(100, 200, 1000));
    props.onPressIn?.();
    props.onTouchEnd?.(touchAt(100, 200, 1100));

    expect(press).not.toHaveBeenCalled();
  });

  it('forgets an earlier press in when the next touch starts', () => {
    const {press, props} = setup();

    props.onTouchStart?.(touchAt(100, 200, 1000));
    props.onPressIn?.();
    props.onTouchEnd?.(touchAt(100, 200, 1100));
    props.onTouchStart?.(touchAt(100, 200, 2000));
    props.onTouchEnd?.(touchAt(100, 200, 2100));

    expect(press).toHaveBeenCalledTimes(1);
  });

  it('does not press when the finger scrolled', () => {
    const {press, props} = setup();

    props.onTouchStart?.(touchAt(100, 200, 1000));
    props.onTouchEnd?.(touchAt(100, 240, 1100));

    expect(press).not.toHaveBeenCalled();
  });

  it('does not press after a long touch', () => {
    const {press, props} = setup();

    props.onTouchStart?.(touchAt(100, 200, 1000));
    props.onTouchEnd?.(touchAt(100, 200, 1700));

    expect(press).not.toHaveBeenCalled();
  });

  it('does not press when the touch is cancelled or has two fingers', () => {
    const {press, props} = setup();

    props.onTouchStart?.(touchAt(100, 200, 1000));
    props.onTouchCancel?.();
    props.onTouchEnd?.(touchAt(100, 200, 1100));
    props.onTouchStart?.(touchAt(100, 200, 2000, 2));
    props.onTouchEnd?.(touchAt(100, 200, 2100));

    expect(press).not.toHaveBeenCalled();
  });

  it('does not press from an end without a start', () => {
    const {press, props} = setup();

    props.onTouchEnd?.(touchAt(100, 200, 1100));

    expect(press).not.toHaveBeenCalled();
  });

  it('calls the press of the latest render', () => {
    const first = jest.fn();
    const second = jest.fn();
    const {result, rerender} = renderHook(
      ({press}: {press: () => void}) => usePressUnderKeyboardDismissal(press),
      {initialProps: {press: first}},
    );
    const props = result.current;

    rerender({press: second});

    // The same props, so a memoized pressable does not render again.
    expect(result.current).toBe(props);

    props.onTouchStart?.(touchAt(100, 200, 1000));
    props.onTouchEnd?.(touchAt(100, 200, 1100));

    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });

  it('adds nothing without a press', () => {
    const {result} = renderHook(() =>
      usePressUnderKeyboardDismissal(undefined),
    );

    expect(result.current).toEqual({});
  });

  it('adds nothing on the web', () => {
    Platform.OS = 'web';

    expect(setup().props).toEqual({});
  });
});
