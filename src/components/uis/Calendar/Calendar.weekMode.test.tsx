import * as React from 'react';
import {fireEvent, render} from '@testing-library/react-native';

import {createComponent} from '../../../../test/testUtils';
import {Calendar} from './Calendar';
import type {CalendarProps, CalendarRef} from './types';
import {resolveWeekAnchor} from './utils';

/** A Monday. Injected so nothing in the suite depends on the wall clock. */
const TODAY = '2026-08-24';

const title = (lib: ReturnType<typeof render>): string =>
  lib.getByTestId('calendar-header-title').props.children;

/** The keys of the rendered days, in order. */
const dayKeys = (lib: ReturnType<typeof render>): string[] =>
  lib
    .getAllByTestId(/^calendar-day-\d{4}-\d{2}-\d{2}$/)
    .map((node) => String(node.props.testID).slice('calendar-day-'.length));

const make = (props: Partial<CalendarProps>): React.JSX.Element =>
  createComponent(
    <Calendar
      locale="en-US"
      paging="none"
      today={TODAY}
      weekStart={0}
      {...props}
    />,
  );

describe('[Calendar] resolveWeekAnchor', () => {
  it('takes the selected day when the month grid shows it', () => {
    expect(resolveWeekAnchor('2026-08', '2026-08-12', TODAY, 0, true, 1)).toBe(
      '2026-08-12',
    );
    // September 3 is a trailing day of the six row August grid.
    expect(resolveWeekAnchor('2026-08', '2026-09-03', TODAY, 0, true, 1)).toBe(
      '2026-09-03',
    );
  });

  it('falls back to today, then to the 1st', () => {
    expect(resolveWeekAnchor('2026-08', '2026-11-12', TODAY, 0, true, 1)).toBe(
      TODAY,
    );
    expect(resolveWeekAnchor('2026-08', null, TODAY, 0, true, 1)).toBe(TODAY);
    expect(resolveWeekAnchor('2026-05', null, TODAY, 0, true, 1)).toBe(
      '2026-05-01',
    );
  });

  it('reads the rows the month really has without fixedWeeks', () => {
    // August 2026 needs six rows from Sunday; they end on September 5.
    expect(resolveWeekAnchor('2026-08', '2026-09-05', TODAY, 0, false, 1)).toBe(
      '2026-09-05',
    );
    // February 2026 fills four rows exactly, so March 3 is not shown.
    expect(resolveWeekAnchor('2026-02', '2026-03-03', TODAY, 0, false, 1)).toBe(
      '2026-02-01',
    );
    expect(resolveWeekAnchor('2026-02', '2026-03-03', TODAY, 0, true, 1)).toBe(
      '2026-03-03',
    );
  });

  it('covers both months of a pair', () => {
    expect(resolveWeekAnchor('2026-08', '2026-07-09', TODAY, 0, true, 2)).toBe(
      '2026-07-09',
    );
    expect(resolveWeekAnchor('2026-07', null, TODAY, 0, true, 2)).toBe(TODAY);
    expect(resolveWeekAnchor('2026-03', null, TODAY, 0, true, 2)).toBe(
      '2026-03-01',
    );
  });
});

describe('[Calendar] switching to week mode', () => {
  it('shows the week of the selected day after the month was turned', () => {
    const props = {defaultMonth: '2026-08', defaultValue: '2026-09-17'};
    const lib = render(make({...props, mode: 'month'}));

    // Turning the month leaves an anchor that names no day.
    fireEvent.press(lib.getByTestId('calendar-next'));
    expect(title(lib)).toBe('September 2026');

    lib.rerender(make({...props, mode: 'week'}));

    expect(dayKeys(lib)).toEqual([
      '2026-09-13',
      '2026-09-14',
      '2026-09-15',
      '2026-09-16',
      '2026-09-17',
      '2026-09-18',
      '2026-09-19',
    ]);
  });

  it('shows the week of today when the selection is in another month', () => {
    const lib = render(
      make({mode: 'week', month: '2026-08', value: '2026-11-03'}),
    );

    expect(dayKeys(lib)[0]).toBe('2026-08-23');
    expect(dayKeys(lib)).toHaveLength(7);
  });

  it('shows the first week when neither is in the month', () => {
    const lib = render(make({mode: 'week', month: '2026-05', value: null}));

    // May 1, 2026 is a Friday.
    expect(dayKeys(lib)[0]).toBe('2026-04-26');
  });

  it('follows a pressed day when the mode is switched on the ref', () => {
    const ref = React.createRef<CalendarRef>();
    const lib = render(
      createComponent(
        <Calendar
          defaultMonth="2026-08"
          paging="none"
          ref={ref}
          today={TODAY}
          weekStart={0}
        />,
      ),
    );

    fireEvent.press(lib.getByTestId('calendar-day-2026-08-05'));
    React.act(() => ref.current?.setMode('week'));

    expect(dayKeys(lib)[0]).toBe('2026-08-02');
    expect(dayKeys(lib)).toHaveLength(7);
  });

  it('opens a week calendar on the week of its selection', () => {
    const lib = render(
      make({
        defaultMode: 'week',
        defaultMonth: '2026-08',
        defaultValue: '2026-08-12',
      }),
    );

    expect(dayKeys(lib)[0]).toBe('2026-08-09');
  });

  it('keeps the week of an anchor that names a day', () => {
    const lib = render(
      make({mode: 'week', month: '2026-08-03', value: '2026-08-20'}),
    );

    expect(dayKeys(lib)[0]).toBe('2026-08-02');
  });

  it('keeps the day of defaultMonth when the mode is controlled', () => {
    // Today is in the same month. The anchor names August 1, a Saturday.
    const lib = render(make({mode: 'week', defaultMonth: '2026-08-01'}));

    expect(dayKeys(lib)[0]).toBe('2026-07-26');
  });

  it('keeps that day in view when the week start changes', () => {
    const props = {mode: 'week', defaultMonth: '2026-08-01'} as const;
    const lib = render(make(props));

    lib.rerender(make({...props, weekStart: 1}));

    // Monday July 27 to Sunday August 2.
    expect(dayKeys(lib)[0]).toBe('2026-07-27');
    expect(dayKeys(lib)).toContain('2026-08-01');
  });

  it('steps from the week it shows', () => {
    const onMonthChange = jest.fn();
    const lib = render(
      make({
        defaultMonth: '2026-08',
        defaultValue: '2026-08-12',
        mode: 'week',
        onMonthChange,
      }),
    );

    fireEvent.press(lib.getByTestId('calendar-next'));

    expect(onMonthChange.mock.calls[0][1]).toBe('2026-08-16');
    expect(dayKeys(lib)[0]).toBe('2026-08-16');
  });
});

describe('[Calendar] a week anchored on a month', () => {
  it('stays on its week when only the value changes', () => {
    const onMonthChange = jest.fn();
    const props = {mode: 'week', month: '2026-08', onMonthChange} as const;
    const lib = render(make({...props, value: '2026-08-12'}));

    expect(dayKeys(lib)[0]).toBe('2026-08-09');

    lib.rerender(make({...props, value: '2026-08-19'}));

    expect(dayKeys(lib)[0]).toBe('2026-08-09');
    expect(onMonthChange).not.toHaveBeenCalled();

    lib.rerender(make({...props, value: null}));

    expect(dayKeys(lib)[0]).toBe('2026-08-09');
  });

  it('stays on its week when today changes', () => {
    const props = {mode: 'week', month: '2026-08', value: null} as const;
    const lib = render(make(props));

    expect(dayKeys(lib)[0]).toBe('2026-08-23');

    lib.rerender(make({...props, today: '2026-08-30'}));

    expect(dayKeys(lib)[0]).toBe('2026-08-23');
  });

  it('picks the week again when the application changes the month', () => {
    const lib = render(
      make({mode: 'week', month: '2026-08', value: '2026-08-12'}),
    );

    lib.rerender(make({mode: 'week', month: '2026-09', value: '2026-09-17'}));

    expect(dayKeys(lib)[0]).toBe('2026-09-13');
  });

  it('picks the week again when the mode returns to week', () => {
    const props = {month: '2026-08'} as const;
    const lib = render(make({...props, mode: 'week', value: '2026-08-12'}));

    lib.rerender(make({...props, mode: 'week', value: '2026-08-19'}));
    lib.rerender(make({...props, mode: 'month', value: '2026-08-19'}));
    lib.rerender(make({...props, mode: 'week', value: '2026-08-19'}));

    expect(dayKeys(lib)[0]).toBe('2026-08-16');
  });

  it('keeps the same days when the week start changes', () => {
    const props = {mode: 'week', month: '2026-08'} as const;
    const lib = render(make({...props, value: '2026-08-12'}));

    lib.rerender(make({...props, value: '2026-08-19', weekStart: 1}));

    // The week of August 12, now from Monday.
    expect(dayKeys(lib)[0]).toBe('2026-08-10');
  });
});

describe('[Calendar] week mode with monthsToShow 2', () => {
  it('shows one week, one weekday row and the title of that week', () => {
    const lib = render(
      make({mode: 'week', month: '2026-08-24', monthsToShow: 2}),
    );

    expect(dayKeys(lib)).toHaveLength(7);
    expect(
      lib.getAllByTestId('calendar-weekday-row', {includeHiddenElements: true}),
    ).toHaveLength(1);
    expect(title(lib)).toBe(
      render(make({mode: 'week', month: '2026-08-24'})).getByTestId(
        'calendar-header-title',
      ).props.children,
    );
  });

  it('is as wide as one month', () => {
    const width = (monthsToShow: 1 | 2): unknown =>
      render(make({mode: 'week', monthsToShow, size: 44}))
        .getByTestId('calendar')
        .props.style.find(
          (part: {maxWidth?: number} | null) => part?.maxWidth !== undefined,
        ).maxWidth;

    expect(width(2)).toBe(width(1));
  });

  it('still draws two months in month mode', () => {
    const lib = render(make({month: '2026-07', monthsToShow: 2}));

    expect(lib.getByTestId('calendar-page-2026-07')).toBeTruthy();
    expect(lib.getByTestId('calendar-page-2026-08')).toBeTruthy();
    expect(
      lib.getAllByTestId('calendar-weekday-row', {includeHiddenElements: true}),
    ).toHaveLength(2);
  });
});
