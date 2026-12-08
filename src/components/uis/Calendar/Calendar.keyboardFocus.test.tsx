import * as React from 'react';
import {I18nManager, Platform, View} from 'react-native';
import {fireEvent, render} from '@testing-library/react-native';

import {createComponent} from '../../../../test/testUtils';
import {Calendar} from './Calendar';
import type {CalendarProps, CalendarRef} from './types';

/** Injected so nothing in the suite depends on the wall clock. */
const TODAY = '2026-08-05';

type KeyEvent = {key: string; currentTarget?: unknown};

const press = (lib: ReturnType<typeof render>, event: KeyEvent): void => {
  fireEvent(lib.getByTestId('calendar'), 'keyDown', event);
};

const tabStop = (lib: ReturnType<typeof render>, key: string): number =>
  lib.getByTestId(`calendar-day-${key}`).props.tabIndex;

const make = (props: Partial<CalendarProps> = {}): React.JSX.Element =>
  createComponent(
    <Calendar month="2026-08" paging="none" today={TODAY} {...props} />,
  );

/** The test ids of the views `focus()` was called on, in order. */
const focusedIds = (focus: jest.SpyInstance): unknown[] =>
  focus.mock.contexts.map(
    (view) => (view as {props: {testID?: string}}).props.testID,
  );

/** Every host view shares one `focus`, so the spy sees all of them. */
const spyOnFocus = (): jest.SpyInstance =>
  jest.spyOn(
    (View as unknown as {prototype: {focus: () => void}}).prototype,
    'focus',
  );

afterEach(() => {
  jest.restoreAllMocks();
});

describe('[Calendar] keyboard focus on the web', () => {
  let focus: jest.SpyInstance;

  beforeEach(() => {
    jest.replaceProperty(Platform, 'OS', 'web');
    focus = spyOnFocus();
  });

  it('focuses the day the arrow keys move to', () => {
    const lib = render(make());

    press(lib, {key: 'ArrowRight'});

    expect(tabStop(lib, '2026-08-06')).toBe(0);
    expect(focusedIds(focus)).toEqual(['calendar-day-2026-08-06']);

    press(lib, {key: 'ArrowDown'});

    expect(focusedIds(focus)).toEqual([
      'calendar-day-2026-08-06',
      'calendar-day-2026-08-13',
    ]);
  });

  it('focuses the day on the page the keys turn to, once', () => {
    const lib = render(
      make({defaultMonth: '2026-08', month: undefined, paging: 'swipe'}),
    );

    press(lib, {key: 'PageDown'});

    // September 5 is also mounted on the neighboring pages.
    expect(lib.getByTestId('calendar-header-title').props.children).toContain(
      'September',
    );
    expect(focusedIds(focus)).toEqual(['calendar-day-2026-09-05']);
  });

  it('focuses the day itself, not the copy the month beside it shows', () => {
    const lib = render(
      make({
        defaultMonth: '2026-07',
        month: undefined,
        monthsToShow: 2,
        // The copy of August 1 in the July grid is an empty cell here, which
        // could take the request and focus nothing.
        showOutsideDays: false,
        today: '2026-07-31',
      }),
    );

    press(lib, {key: 'ArrowRight'});

    expect(focusedIds(focus)).toEqual(['calendar-day-2026-08-01']);
  });

  it('leaves focus alone when a key selects or does not move', () => {
    const lib = render(make({maxDate: '2026-08-31'}));

    press(lib, {key: 'Enter'});
    // The next month lies past maxDate, so the tab stop stays.
    press(lib, {key: 'PageDown'});

    expect(focus).not.toHaveBeenCalled();
  });

  it('does not take focus when the page is turned by a button', () => {
    const lib = render(make({defaultMonth: '2026-08', month: undefined}));

    press(lib, {key: 'ArrowRight'});
    focus.mockClear();
    fireEvent.press(lib.getByTestId('calendar-next'));
    fireEvent.press(lib.getByTestId('calendar-prev'));

    expect(tabStop(lib, '2026-08-06')).toBe(0);
    expect(focus).not.toHaveBeenCalled();
  });

  describe('with a month the application sets in a later render', () => {
    /** Page Down from August 5: the request is for September 5. */
    const askForSeptember = (
      props: Partial<CalendarProps> = {},
    ): ReturnType<typeof render> => {
      const lib = render(make(props));

      press(lib, {key: 'PageDown'});

      return lib;
    };

    it('focuses the day once its page arrives', () => {
      const onMonthChange = jest.fn();
      const lib = askForSeptember({onMonthChange});

      // The key press has rendered, and the month has not changed yet.
      expect(onMonthChange).toHaveBeenCalledTimes(1);
      expect(focus).not.toHaveBeenCalled();

      lib.rerender(make({onMonthChange}));
      lib.rerender(make({month: '2026-09', onMonthChange}));

      expect(focusedIds(focus)).toEqual(['calendar-day-2026-09-05']);

      lib.rerender(make({month: '2026-08', onMonthChange}));
      lib.rerender(make({month: '2026-09', onMonthChange}));

      expect(focus).toHaveBeenCalledTimes(1);
    });

    it('drops the request when a header button turns the page first', () => {
      const lib = askForSeptember();

      fireEvent.press(lib.getByTestId('calendar-next'));
      lib.rerender(make({month: '2026-09'}));

      expect(tabStop(lib, '2026-09-05')).toBe(0);
      expect(focus).not.toHaveBeenCalled();
    });

    it('drops the request when a day is pressed first', () => {
      const lib = askForSeptember();

      fireEvent.press(lib.getByTestId('calendar-day-2026-08-10'));
      lib.rerender(make({month: '2026-09'}));

      expect(focus).not.toHaveBeenCalled();
    });

    it('drops the request when the ref moves the tab stop first', () => {
      const ref = React.createRef<CalendarRef>();
      const lib = render(
        createComponent(
          <Calendar month="2026-08" paging="none" ref={ref} today={TODAY} />,
        ),
      );

      press(lib, {key: 'PageDown'});
      React.act(() => ref.current?.focusDay('2026-08-20'));
      lib.rerender(
        createComponent(
          <Calendar month="2026-09" paging="none" ref={ref} today={TODAY} />,
        ),
      );

      expect(focus).not.toHaveBeenCalled();
    });

    it('drops the request when the application shows another page', () => {
      const lib = askForSeptember();

      lib.rerender(make({month: '2026-10'}));
      lib.rerender(make({month: '2026-09'}));

      expect(focus).not.toHaveBeenCalled();
    });

    it('lets a newer key replace the request', () => {
      const lib = askForSeptember();

      // September 5 closes the August grid, so the tab stop is on it.
      press(lib, {key: 'ArrowRight'});
      lib.rerender(make({month: '2026-09'}));

      expect(focusedIds(focus)).toEqual(['calendar-day-2026-09-06']);
    });
  });

  it('swaps the horizontal arrows where the calendar is laid out right to left', () => {
    (globalThis as {getComputedStyle?: unknown}).getComputedStyle = () => ({
      direction: 'rtl',
    });

    const lib = render(make());

    press(lib, {key: 'ArrowLeft', currentTarget: {}});

    expect(tabStop(lib, '2026-08-06')).toBe(0);

    delete (globalThis as {getComputedStyle?: unknown}).getComputedStyle;
  });
});

describe('[Calendar] keyboard on native', () => {
  it('moves the tab stop without calling focus', () => {
    const focus = spyOnFocus();
    const lib = render(make());

    press(lib, {key: 'ArrowRight'});

    expect(tabStop(lib, '2026-08-06')).toBe(0);
    expect(focus).not.toHaveBeenCalled();
  });

  it('swaps the horizontal arrows in a right-to-left app', () => {
    jest.replaceProperty(I18nManager, 'isRTL', true);

    const lib = render(make());

    press(lib, {key: 'ArrowLeft'});

    expect(tabStop(lib, '2026-08-06')).toBe(0);
  });
});
