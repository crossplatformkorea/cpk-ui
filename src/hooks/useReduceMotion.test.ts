import {AccessibilityInfo} from 'react-native';
import {act, renderHook} from '@testing-library/react-native';

import {useReduceMotion} from './useReduceMotion';

afterEach(() => jest.restoreAllMocks());

describe('useReduceMotion', () => {
  it('reports the setting once the system answers, and follows a change', async () => {
    let change: (enabled: boolean) => void = () => undefined;

    jest
      .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
      .mockResolvedValue(true);
    jest
      .spyOn(AccessibilityInfo, 'addEventListener')
      .mockImplementation((_event, listener) => {
        change = listener as (enabled: boolean) => void;

        return {remove: jest.fn()} as ReturnType<
          typeof AccessibilityInfo.addEventListener
        >;
      });

    const {result} = renderHook(() => useReduceMotion());

    expect(result.current).toBe(false);

    await act(async () => {});

    expect(result.current).toBe(true);

    act(() => change(false));

    expect(result.current).toBe(false);
  });

  it('unmounts where the platform returns no subscription', () => {
    jest
      .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
      .mockResolvedValue(false);
    // react-native-web without `matchMedia`, as in a server render.
    jest
      .spyOn(AccessibilityInfo, 'addEventListener')
      .mockReturnValue(undefined as never);

    const {unmount} = renderHook(() => useReduceMotion());

    expect(() => unmount()).not.toThrow();
  });
});
