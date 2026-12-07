import {act, renderHook} from '@testing-library/react-native';
import {AccessibilityInfo, AppState, type AppStateStatus} from 'react-native';

import {
  resolveKeyboardAction,
  useReduceMotion,
  useShallowStable,
  useToday,
} from './useCalendarState';
import {toDayKey} from './utils';

describe('[Calendar] useToday', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('returns local noon of an explicit date or day key', () => {
    const fromDate = renderHook(() => useToday(new Date(2026, 7, 24, 3)));
    const fromKey = renderHook(() => useToday('2026-08-24'));

    expect(fromDate.result.current).toEqual(new Date(2026, 7, 24, 12));
    expect(fromKey.result.current).toEqual(new Date(2026, 7, 24, 12));
  });

  it('moves to the next day after local midnight', () => {
    jest.setSystemTime(new Date(2026, 7, 24, 23, 59));
    const {result, unmount} = renderHook(() => useToday());

    expect(toDayKey(result.current)).toBe('2026-08-24');

    act(() => {
      jest.advanceTimersByTime(2 * 60 * 1000);
    });

    expect(toDayKey(result.current)).toBe('2026-08-25');

    // The timer re-arms for the following midnight.
    act(() => {
      jest.advanceTimersByTime(24 * 60 * 60 * 1000);
    });

    expect(toDayKey(result.current)).toBe('2026-08-26');
    unmount();
  });

  it('refreshes when the app returns to the foreground', () => {
    let onChange: ((state: AppStateStatus) => void) | undefined;
    const remove = jest.fn();

    jest
      .spyOn(AppState, 'addEventListener')
      .mockImplementation((_type, listener) => {
        onChange = listener as (state: AppStateStatus) => void;

        return {remove} as ReturnType<typeof AppState.addEventListener>;
      });
    jest.setSystemTime(new Date(2026, 7, 24, 10));
    const {result, unmount} = renderHook(() => useToday());
    const first = result.current;

    // Same day: background/foreground keeps the same object, so nothing re-renders.
    act(() => onChange?.('active'));
    expect(result.current).toBe(first);

    // The device slept through midnight without the timer firing.
    jest.setSystemTime(new Date(2026, 7, 26, 9));
    act(() => onChange?.('background'));
    expect(toDayKey(result.current)).toBe('2026-08-24');

    act(() => onChange?.('active'));
    expect(toDayKey(result.current)).toBe('2026-08-26');

    unmount();
    expect(remove).toHaveBeenCalledTimes(1);
  });

  it('does not subscribe when today is explicit', () => {
    const spy = jest.spyOn(AppState, 'addEventListener');

    renderHook(() => useToday('2026-08-24'));

    expect(spy).not.toHaveBeenCalled();
  });
});

describe('[Calendar] useReduceMotion', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('follows the system setting and its change events', async () => {
    let onChange: ((enabled: boolean) => void) | undefined;
    const remove = jest.fn();

    jest
      .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
      .mockResolvedValue(true);
    jest
      .spyOn(AccessibilityInfo, 'addEventListener')
      .mockImplementation((_type, listener) => {
        onChange = listener as unknown as (enabled: boolean) => void;

        return {remove} as unknown as ReturnType<
          typeof AccessibilityInfo.addEventListener
        >;
      });

    const {result, unmount} = renderHook(() => useReduceMotion());

    expect(result.current).toBe(false);

    await act(async () => {
      await Promise.resolve();
    });
    expect(result.current).toBe(true);

    act(() => onChange?.(false));
    expect(result.current).toBe(false);

    unmount();
    expect(remove).toHaveBeenCalledTimes(1);

    // A late event after unmount is ignored instead of updating unmounted state.
    expect(() => onChange?.(true)).not.toThrow();
  });

  it('stays off when the setting cannot be read', async () => {
    jest
      .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
      .mockRejectedValue(new Error('unavailable'));

    const {result} = renderHook(() => useReduceMotion());

    await act(async () => {
      await Promise.resolve();
    });

    expect(result.current).toBe(false);
  });
});

describe('[Calendar] resolveKeyboardAction', () => {
  const base = {
    shiftKey: false,
    focusedKey: '2026-08-19' as const, // Wednesday
    weekStart: 0 as const,
    isRTL: false,
    mode: 'month' as const,
  };

  const moveTo = (
    overrides: Partial<Parameters<typeof resolveKeyboardAction>[0]> & {
      key: string;
    },
  ): string | null => {
    const action = resolveKeyboardAction({...base, ...overrides});

    return action?.type === 'move' ? action.key : null;
  };

  it('moves by day and week with the arrow keys', () => {
    expect(moveTo({key: 'ArrowLeft'})).toBe('2026-08-18');
    expect(moveTo({key: 'ArrowRight'})).toBe('2026-08-20');
    expect(moveTo({key: 'ArrowUp'})).toBe('2026-08-12');
    expect(moveTo({key: 'ArrowDown'})).toBe('2026-08-26');
  });

  it('mirrors horizontal arrows in right-to-left layouts', () => {
    expect(moveTo({key: 'ArrowLeft', isRTL: true})).toBe('2026-08-20');
    expect(moveTo({key: 'ArrowRight', isRTL: true})).toBe('2026-08-18');
  });

  it('jumps to the start and end of the week for the configured week start', () => {
    expect(moveTo({key: 'Home'})).toBe('2026-08-16');
    expect(moveTo({key: 'End'})).toBe('2026-08-22');
    expect(moveTo({key: 'Home', weekStart: 1})).toBe('2026-08-17');
    expect(moveTo({key: 'End', weekStart: 1})).toBe('2026-08-23');
  });

  it('pages by month, by week in week mode, and by year with shift', () => {
    expect(moveTo({key: 'PageUp'})).toBe('2026-07-19');
    expect(moveTo({key: 'PageDown'})).toBe('2026-09-19');
    expect(moveTo({key: 'PageUp', mode: 'week'})).toBe('2026-08-12');
    expect(moveTo({key: 'PageDown', mode: 'week'})).toBe('2026-08-26');
    expect(moveTo({key: 'PageUp', shiftKey: true})).toBe('2025-08-19');
    expect(moveTo({key: 'PageDown', shiftKey: true})).toBe('2027-08-19');
  });

  it('selects on Enter and Space and ignores other keys', () => {
    for (const key of ['Enter', ' ', 'Spacebar']) {
      expect(resolveKeyboardAction({...base, key})).toEqual({type: 'select'});
    }

    expect(resolveKeyboardAction({...base, key: 'a'})).toBeNull();
  });
});

describe('[Calendar] useShallowStable', () => {
  it('keeps the previous identity while the top-level values are equal', () => {
    const {result, rerender} = renderHook(
      ({value}: {value?: Record<string, string>}) => useShallowStable(value),
      {initialProps: {value: {today: 'Today'}}},
    );
    const first = result.current;

    rerender({value: {today: 'Today'}});
    expect(result.current).toBe(first);

    rerender({value: {today: '오늘'}});
    expect(result.current).toEqual({today: '오늘'});
    expect(result.current).not.toBe(first);

    rerender({value: {today: '오늘', other: 'x'}});
    expect(result.current).toEqual({today: '오늘', other: 'x'});

    rerender({value: undefined});
    expect(result.current).toBeUndefined();
  });
});
