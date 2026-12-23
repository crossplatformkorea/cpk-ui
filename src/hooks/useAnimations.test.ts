import {act, renderHook} from '@testing-library/react-native';
import {Animated, Easing, Platform} from 'react-native';

import {
  useFadeAnimation,
  useRotateAnimation,
  useSlideAnimation,
} from './useAnimations';

type AnimatedValueWithGetter = Animated.Value & {__getValue(): number};

const valueOf = (value: Animated.Value): number =>
  (value as AnimatedValueWithGetter).__getValue();

describe('[hooks] useAnimations', () => {
  let timing: jest.SpyInstance;

  beforeEach(() => {
    timing = jest.spyOn(Animated, 'timing');
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  const lastConfig = (): Animated.TimingAnimationConfig =>
    timing.mock.calls[timing.mock.calls.length - 1][1];

  it('fades from the initial visibility and animates on change', () => {
    const {result, rerender} = renderHook(
      ({visible}: {visible: boolean}) => useFadeAnimation(visible),
      {initialProps: {visible: false}},
    );
    const value = result.current;

    expect(valueOf(value)).toBe(0);
    expect(lastConfig()).toMatchObject({
      toValue: 0,
      duration: 200,
      easing: Easing.ease,
      useNativeDriver: true,
    });

    rerender({visible: true});
    act(() => {
      jest.runAllTimers();
    });

    // The same Animated.Value is reused; with the native driver the JS-side
    // value does not move in Jest, so the timing call is what we can observe.
    expect(result.current).toBe(value);
    expect(timing).toHaveBeenLastCalledWith(
      value,
      expect.objectContaining({toValue: 1, useNativeDriver: true}),
    );
  });

  it('slides to 0 when visible and to 1 when hidden', () => {
    const {result, rerender} = renderHook(
      ({visible}: {visible: boolean}) => useSlideAnimation(visible),
      {initialProps: {visible: true}},
    );

    expect(valueOf(result.current)).toBe(0);

    rerender({visible: false});
    act(() => {
      jest.runAllTimers();
    });

    expect(timing).toHaveBeenLastCalledWith(
      result.current,
      expect.objectContaining({toValue: 1, useNativeDriver: true}),
    );
  });

  it('rotates toward 1 while active and passes custom timing options', () => {
    const easing = Easing.linear;
    const {result, rerender} = renderHook(
      ({active}: {active: boolean}) =>
        useRotateAnimation(active, {
          duration: 500,
          easing,
          useNativeDriver: false,
        }),
      {initialProps: {active: false}},
    );

    expect(valueOf(result.current)).toBe(0);

    rerender({active: true});
    act(() => {
      jest.runAllTimers();
    });

    expect(lastConfig()).toMatchObject({
      toValue: 1,
      duration: 500,
      easing,
      useNativeDriver: false,
    });
    expect(valueOf(result.current)).toBe(1);
  });

  it('leaves the native driver out on the web, which has none', () => {
    jest.replaceProperty(Platform, 'OS', 'web');

    renderHook(() => useFadeAnimation(true));
    expect(lastConfig().useNativeDriver).toBe(false);
    renderHook(() => useSlideAnimation(true));
    expect(lastConfig().useNativeDriver).toBe(false);
    renderHook(() => useRotateAnimation(true));
    expect(lastConfig().useNativeDriver).toBe(false);
  });
});
