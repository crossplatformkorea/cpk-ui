import * as React from 'react';
import {render} from '@testing-library/react-native';
import {withTiming} from 'react-native-reanimated';

import {createComponent} from '../../../../test/testUtils';
import {Calendar} from './Calendar';
import type {CalendarLabels, CalendarProps, CalendarRef} from './types';

jest.mock('react-native-reanimated', () => ({
  ...jest.requireActual('react-native-reanimated/mock'),
  useReducedMotion: jest.fn(() => false),
  withTiming: jest.fn((value: number) => value),
}));

/** Injected so nothing in the suite depends on the wall clock. */
const TODAY = '2026-08-24';

/** The durations of the month and week transitions started so far. */
const collapseDurations = (): unknown[] =>
  jest
    .mocked(withTiming)
    .mock.calls.map(([, config]) => (config as {duration?: number}).duration);

const mount = (
  props: Partial<CalendarProps> = {},
): React.RefObject<CalendarRef | null> => {
  const ref = React.createRef<CalendarRef>();

  render(
    createComponent(
      <Calendar
        defaultMonth="2026-08"
        paging="none"
        ref={ref}
        today={TODAY}
        {...props}
      />,
    ),
  );
  jest.mocked(withTiming).mockClear();

  return ref;
};

describe('[Calendar] setMode on the ref', () => {
  it('plays the transition unless told not to', () => {
    const ref = mount();

    React.act(() => ref.current?.setMode('week'));
    React.act(() => ref.current?.setMode('month', true));

    expect(collapseDurations()).toEqual([220, 220]);
  });

  it('switches at once with animated false', () => {
    const onModeChange = jest.fn();
    const ref = mount({onModeChange});

    React.act(() => ref.current?.setMode('week', false));

    expect(collapseDurations()).toEqual([0]);
    expect(onModeChange).toHaveBeenCalledWith('week');

    // The request does not outlive the switch it was made for.
    React.act(() => ref.current?.setMode('month'));

    expect(collapseDurations()).toEqual([0, 220]);
  });

  it('forgets a request for the mode it is already in', () => {
    const ref = mount();

    React.act(() => ref.current?.setMode('month', false));
    React.act(() => ref.current?.setMode('week'));

    expect(collapseDurations()).toEqual([220]);
  });

  it('leaves a caller driven collapse alone', () => {
    const ref = mount({collapseProgress: {value: 0}});

    React.act(() => ref.current?.setMode('week', false));

    expect(collapseDurations()).toEqual([]);
  });
});

describe('[Calendar] removed API', () => {
  it('takes no animated argument on the paging methods', () => {
    const onMonthChange = jest.fn();
    const ref = mount({onMonthChange});

    React.act(() => {
      // @ts-expect-error The page always changes at once.
      ref.current?.next(false);
      // @ts-expect-error The page always changes at once.
      ref.current?.previous(false);
      // @ts-expect-error The page always changes at once.
      ref.current?.goToMonth('2026-10', false);
      // @ts-expect-error The page always changes at once.
      ref.current?.goToToday(false);
    });

    expect(onMonthChange).toHaveBeenCalledTimes(4);
  });

  it('has no selected label', () => {
    const labels: CalendarLabels = {
      today: 'Today',
      // @ts-expect-error The selected state is in the accessibility state.
      selected: 'Selected',
    };

    expect(labels.today).toBe('Today');
  });
});
