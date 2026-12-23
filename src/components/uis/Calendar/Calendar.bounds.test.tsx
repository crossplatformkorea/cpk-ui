import * as React from 'react';
import {fireEvent, render} from '@testing-library/react-native';
import {State} from 'react-native-gesture-handler';
import {
  fireGestureHandler,
  getByGestureTestId,
} from 'react-native-gesture-handler/jest-utils';

import {createComponent} from '../../../../test/testUtils';
import {Calendar} from './Calendar';
import type {CalendarProps, CalendarRef} from './types';
import {clampPageKey} from './utils';

/** Injected so nothing in the suite depends on the wall clock. */
const TODAY = '2026-08-24';

const swipe = (translationX: number): void => {
  fireGestureHandler(getByGestureTestId('calendar-pager-pan'), [
    {state: State.BEGAN, translationX: 0, velocityX: 0},
    {state: State.ACTIVE, translationX: 0, velocityX: 0},
    {state: State.ACTIVE, translationX, velocityX: 0},
    {state: State.END, translationX, velocityX: 0},
  ]);
};

const layOut = (lib: ReturnType<typeof render>): void => {
  fireEvent(lib.getByTestId('calendar-pager'), 'layout', {
    nativeEvent: {layout: {x: 0, y: 0, width: 350, height: 300}},
  });
};

const press = (lib: ReturnType<typeof render>, key: string): void => {
  fireEvent(lib.getByTestId('calendar'), 'keyDown', {key});
};

const pagedKeys = (onMonthChange: jest.Mock): string[] =>
  onMonthChange.mock.calls.map((call) => call[1]);

const tabStop = (lib: ReturnType<typeof render>, key: string): number =>
  lib.getByTestId(`calendar-day-${key}`).props.tabIndex;

describe('[Calendar] clampPageKey', () => {
  it('leaves a page inside the bounds alone', () => {
    expect(clampPageKey('2026-09', '2026-08', '2026-07', '2026-10')).toBe(
      '2026-09',
    );
    expect(clampPageKey('2031-01', '2026-08', null, null)).toBe('2031-01');
  });

  it('stops on the page that holds the bound', () => {
    expect(clampPageKey('2027-02', '2026-08', null, '2026-10')).toBe('2026-10');
    expect(clampPageKey('2025-02', '2026-08', '2026-07', null)).toBe('2026-07');
    expect(clampPageKey('2026-08-30', '2026-08-23', null, '2026-08-23')).toBe(
      '2026-08-23',
    );
  });

  it('only lets a page past a bound come back toward it', () => {
    // Past maxDate: further away is refused, closer is allowed.
    expect(clampPageKey('2026-12', '2026-11', null, '2026-08')).toBe('2026-11');
    expect(clampPageKey('2026-10', '2026-11', null, '2026-08')).toBe('2026-10');
    // Before minDate, the mirror image.
    expect(clampPageKey('2026-03', '2026-04', '2026-08', null)).toBe('2026-04');
    expect(clampPageKey('2026-05', '2026-04', '2026-08', null)).toBe('2026-05');
  });
});

describe('[Calendar] minDate and maxDate stop every page turn', () => {
  const bounded = (
    props: Partial<CalendarProps> & {ref?: React.Ref<CalendarRef>},
  ): React.JSX.Element =>
    createComponent(
      <Calendar
        defaultMonth="2026-08"
        maxDate="2026-09-10"
        minDate="2026-07-20"
        today={TODAY}
        {...props}
      />,
    );

  it('stops the ref methods on the pages that hold the bounds', () => {
    const onMonthChange = jest.fn();
    const ref = React.createRef<CalendarRef>();

    render(bounded({onMonthChange, paging: 'none', ref}));

    React.act(() => ref.current?.next());
    React.act(() => ref.current?.next());
    React.act(() => ref.current?.goToMonth('2030-01'));

    expect(pagedKeys(onMonthChange)).toEqual(['2026-09']);

    React.act(() => ref.current?.goToMonth('2020-01'));
    React.act(() => ref.current?.previous());

    expect(pagedKeys(onMonthChange)).toEqual(['2026-09', '2026-07']);
    expect(onMonthChange.mock.calls[1][2]).toBe('imperative');
  });

  it('stops goToToday when today is past maxDate', () => {
    const onMonthChange = jest.fn();
    const ref = React.createRef<CalendarRef>();

    render(
      bounded({
        defaultMonth: '2026-06',
        maxDate: '2026-07-15',
        minDate: undefined,
        onMonthChange,
        paging: 'none',
        ref,
      }),
    );

    React.act(() => ref.current?.goToToday());

    expect(pagedKeys(onMonthChange)).toEqual(['2026-07']);
  });

  it('does not let the keys leave the bounds', () => {
    const onMonthChange = jest.fn();
    const lib = render(
      bounded({
        defaultMonth: '2026-09',
        defaultValue: '2026-09-08',
        onMonthChange,
        paging: 'none',
      }),
    );

    // October lies past maxDate: the tab stop and the page stay.
    press(lib, 'PageDown');
    press(lib, 'ArrowDown');
    press(lib, 'ArrowDown');
    press(lib, 'ArrowDown');
    press(lib, 'ArrowDown');

    expect(onMonthChange).not.toHaveBeenCalled();
    expect(tabStop(lib, '2026-09-29')).toBe(0);

    // July holds minDate, so the keys reach it, and June stays out of reach.
    press(lib, 'PageUp');
    press(lib, 'PageUp');
    press(lib, 'PageUp');

    expect(pagedKeys(onMonthChange)).toEqual(['2026-08', '2026-07']);
    expect(onMonthChange.mock.calls[0][2]).toBe('keyboard');
    expect(tabStop(lib, '2026-07-29')).toBe(0);
  });

  it('leaves focusDay alone for a day past the bounds', () => {
    const onMonthChange = jest.fn();
    const ref = React.createRef<CalendarRef>();
    const lib = render(bounded({onMonthChange, paging: 'none', ref}));

    React.act(() => ref.current?.focusDay('2026-12-25'));

    expect(onMonthChange).not.toHaveBeenCalled();
    expect(tabStop(lib, TODAY)).toBe(0);

    React.act(() => ref.current?.focusDay('2026-09-02'));

    expect(pagedKeys(onMonthChange)).toEqual(['2026-09']);
    expect(tabStop(lib, '2026-09-02')).toBe(0);
  });

  // The pages beside the visible one are hidden from assistive technology.
  const hidden = {includeHiddenElements: true};

  it('hides the pages beside the visible one from assistive technology', () => {
    const lib = render(
      bounded({
        defaultMonth: '2026-08',
        maxDate: undefined,
        minDate: undefined,
      }),
    );

    expect(lib.getByTestId('calendar-page-2026-08')).toBeTruthy();

    for (const page of ['2026-07', '2026-09']) {
      expect(lib.queryByTestId(`calendar-page-${page}`)).toBeNull();
      expect(lib.getByTestId(`calendar-page-${page}`, hidden)).toBeTruthy();
    }
  });

  it('does not mount or swipe to a page past the bounds', () => {
    const onMonthChange = jest.fn();
    const lib = render(
      bounded({defaultMonth: '2026-09', minDate: undefined, onMonthChange}),
    );

    layOut(lib);

    expect(lib.queryByTestId('calendar-page-2026-10', hidden)).toBeNull();
    expect(lib.getByTestId('calendar-page-2026-08', hidden)).toBeTruthy();

    swipe(-200);

    expect(onMonthChange).not.toHaveBeenCalled();

    swipe(200);

    expect(pagedKeys(onMonthChange)).toEqual(['2026-08']);
    expect(lib.getByTestId('calendar-page-2026-09')).toBeTruthy();
  });

  it('does not swipe before minDate', () => {
    const onMonthChange = jest.fn();
    const lib = render(
      bounded({defaultMonth: '2026-07', maxDate: undefined, onMonthChange}),
    );

    layOut(lib);

    expect(lib.queryByTestId('calendar-page-2026-06', hidden)).toBeNull();

    swipe(200);

    expect(onMonthChange).not.toHaveBeenCalled();

    swipe(-200);

    expect(pagedKeys(onMonthChange)).toEqual(['2026-08']);
  });

  it('stops on the week that holds the bound in week mode', () => {
    const onMonthChange = jest.fn();
    const ref = React.createRef<CalendarRef>();

    render(
      bounded({
        defaultMode: 'week',
        defaultMonth: '2026-08-24',
        maxDate: '2026-09-01',
        minDate: '2026-08-20',
        onMonthChange,
        paging: 'none',
        ref,
        weekStart: 0,
      }),
    );

    React.act(() => ref.current?.next());
    React.act(() => ref.current?.next());
    React.act(() => ref.current?.goToMonth('2026-08-01'));
    React.act(() => ref.current?.previous());

    expect(pagedKeys(onMonthChange)).toEqual(['2026-08-30', '2026-08-16']);
  });

  it('lets a page that starts past a bound come back, and no further out', () => {
    const onMonthChange = jest.fn();
    const ref = React.createRef<CalendarRef>();

    render(
      bounded({
        defaultMonth: undefined,
        month: '2026-12',
        onMonthChange,
        paging: 'none',
        ref,
      }),
    );

    React.act(() => ref.current?.next());

    expect(onMonthChange).not.toHaveBeenCalled();

    React.act(() => ref.current?.previous());

    expect(pagedKeys(onMonthChange)).toEqual(['2026-11']);
  });
});
