import * as React from 'react';
import {fireEvent, render} from '@testing-library/react-native';
import {State} from 'react-native-gesture-handler';
import {
  fireGestureHandler,
  getByGestureTestId,
} from 'react-native-gesture-handler/jest-utils';

import {createComponent} from '../../../../test/testUtils';
import {Calendar} from './Calendar';

/** Injected so nothing in the suite depends on the wall clock. */
const TODAY = new Date(2026, 7, 24, 12);

const swipe = (translationX: number, velocityX = 0): void => {
  fireGestureHandler(getByGestureTestId('calendar-pager-pan'), [
    {state: State.BEGAN, translationX: 0, velocityX: 0},
    {state: State.ACTIVE, translationX: 0, velocityX: 0},
    {state: State.ACTIVE, translationX, velocityX},
    {state: State.END, translationX, velocityX},
  ]);
};

const renderCalendar = (onMonthChange: jest.Mock): ReturnType<typeof render> =>
  render(
    createComponent(
      <Calendar month="2026-08" onMonthChange={onMonthChange} today={TODAY} />,
    ),
  );

const pagedKeys = (onMonthChange: jest.Mock): string[] =>
  onMonthChange.mock.calls.map((call) => call[1]);

describe('[Calendar] swipe paging', () => {
  it('pages forward on a left swipe and backward on a right swipe', () => {
    const onMonthChange = jest.fn();
    const lib = renderCalendar(onMonthChange);

    fireEvent(lib.getByTestId('calendar-pager'), 'layout', {
      nativeEvent: {layout: {x: 0, y: 0, width: 350, height: 300}},
    });

    swipe(-200);
    swipe(200);

    expect(pagedKeys(onMonthChange)).toEqual(['2026-09', '2026-07']);
    expect(onMonthChange.mock.calls.every((call) => call[2] === 'swipe')).toBe(
      true,
    );
  });

  it('springs back when the drag stays under the commit threshold', () => {
    const onMonthChange = jest.fn();
    const lib = renderCalendar(onMonthChange);

    fireEvent(lib.getByTestId('calendar-pager'), 'layout', {
      nativeEvent: {layout: {x: 0, y: 0, width: 350, height: 300}},
    });

    // 28% of 350pt is 98pt.
    swipe(-90);

    expect(onMonthChange).not.toHaveBeenCalled();
  });

  it('commits a short drag when the fling velocity carries it past the threshold', () => {
    const onMonthChange = jest.fn();
    const lib = renderCalendar(onMonthChange);

    fireEvent(lib.getByTestId('calendar-pager'), 'layout', {
      nativeEvent: {layout: {x: 0, y: 0, width: 350, height: 300}},
    });

    // -40pt plus 0.15s of -800pt/s projects to -160pt.
    swipe(-40, -800);

    expect(pagedKeys(onMonthChange)).toEqual(['2026-09']);
  });

  it('measures the threshold against the laid-out width and ignores a zero width', () => {
    const onMonthChange = jest.fn();
    const lib = renderCalendar(onMonthChange);
    const pager = lib.getByTestId('calendar-pager');

    fireEvent(pager, 'layout', {
      nativeEvent: {layout: {x: 0, y: 0, width: 1000, height: 300}},
    });
    swipe(-200);
    expect(onMonthChange).not.toHaveBeenCalled();

    // A zero-width layout (e.g. while hidden) must keep the last real width.
    fireEvent(pager, 'layout', {
      nativeEvent: {layout: {x: 0, y: 0, width: 0, height: 300}},
    });
    swipe(-200);
    expect(onMonthChange).not.toHaveBeenCalled();

    fireEvent(pager, 'layout', {
      nativeEvent: {layout: {x: 0, y: 0, width: 500, height: 300}},
    });
    swipe(-200);
    expect(pagedKeys(onMonthChange)).toEqual(['2026-09']);
  });

  it('does not attach a swipe gesture when paging is none', () => {
    const lib = render(
      createComponent(<Calendar month="2026-08" paging="none" today={TODAY} />),
    );

    expect(lib.getByTestId('calendar-pager')).toBeTruthy();
    expect(() => getByGestureTestId('calendar-pager-pan')).toThrow();
  });
});
