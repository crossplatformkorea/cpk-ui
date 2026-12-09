import * as React from 'react';
import {
  AccessibilityInfo,
  I18nManager,
  Platform,
  StyleSheet,
} from 'react-native';
import {fireEvent, render, within} from '@testing-library/react-native';

import {createComponent} from '../../../../test/testUtils';
import {Icon} from '../Icon/Icon';
import {Calendar} from './Calendar';
import type {CalendarProps} from './types';

/** Injected so nothing in the suite depends on the wall clock. */
const TODAY = '2026-08-24';

const make = (props: Partial<CalendarProps> = {}): React.JSX.Element =>
  createComponent(
    <Calendar
      defaultMonth="2026-08"
      locale="en-US"
      // The test device reports a font scale of 2; this keeps the sizes as
      // the presets give them.
      maxFontSizeMultiplier={1}
      paging="none"
      size="regular"
      today={TODAY}
      {...props}
    />,
  );

afterEach(() => {
  jest.restoreAllMocks();
});

describe('[Calendar] header arrows', () => {
  const arrow = (lib: ReturnType<typeof render>, id: string): unknown =>
    within(lib.getByTestId(id)).UNSAFE_getByType(Icon).props.name;

  it('points the arrows the way the page turns', () => {
    const lib = render(make());

    expect(arrow(lib, 'calendar-prev')).toBe('CaretLeft');
    expect(arrow(lib, 'calendar-next')).toBe('CaretRight');
  });

  it('mirrors the arrows in a right-to-left layout', () => {
    jest.replaceProperty(I18nManager, 'isRTL', true);
    const lib = render(make());

    // The previous button sits on the right there, and points right.
    expect(arrow(lib, 'calendar-prev')).toBe('CaretRight');
    expect(arrow(lib, 'calendar-next')).toBe('CaretLeft');
  });

  it('extends the 28 point arrows to a 44 point target', () => {
    const lib = render(make());
    const slop = {top: 8, bottom: 8, left: 8, right: 8};

    expect(lib.getByTestId('calendar-prev').props.hitSlop).toEqual(slop);
    expect(lib.getByTestId('calendar-next').props.hitSlop).toEqual(slop);
  });

  it('gives the slop a view to fit in, without moving the arrow', () => {
    const lib = render(make());

    for (const id of ['calendar-prev', 'calendar-next']) {
      // A hit slop stops at the view around the pressable.
      let frame = lib.getByTestId(id).parent;

      while (frame && typeof frame.type !== 'string') {
        frame = frame.parent;
      }

      expect(StyleSheet.flatten(frame?.props.style)).toMatchObject({
        minWidth: 44,
        minHeight: 44,
        margin: -8,
        alignItems: 'center',
        justifyContent: 'center',
      });
    }
  });

  it('follows the size of the arrows', () => {
    const lib = render(make({size: 'compact'}));

    // A 15 point arrow with 4 points of padding is 23 points across.
    expect(lib.getByTestId('calendar-prev').props.hitSlop).toEqual({
      top: 10.5,
      bottom: 10.5,
      left: 10.5,
      right: 10.5,
    });
  });

  it('overhangs the arrows on the web, where a hit slop does nothing', () => {
    jest.replaceProperty(Platform, 'OS', 'web');

    const lib = render(make());

    for (const id of ['calendar-prev', 'calendar-next']) {
      const targets = within(lib.getByTestId(id)).getAllByTestId(
        'touch-target-overhang',
        {includeHiddenElements: true},
      );

      expect(targets[0].props.style).toEqual(
        expect.arrayContaining([{top: -8, bottom: -8, start: -8, end: -8}]),
      );
    }
  });
});

describe('[Calendar] page announcement', () => {
  it('announces a page turn once on native, in the words of the label', () => {
    const announce = jest
      .spyOn(AccessibilityInfo, 'announceForAccessibility')
      .mockImplementation(() => undefined);
    const lib = render(
      make({labels: {pageAnnouncement: (page) => `Showing ${page}`}}),
    );

    // The title is not a live region here: Android would read it as well.
    expect(
      lib.getByTestId('calendar-header-title').props.accessibilityLiveRegion,
    ).toBeUndefined();
    expect(announce).not.toHaveBeenCalled();

    fireEvent.press(lib.getByTestId('calendar-next'));

    expect(announce).toHaveBeenCalledTimes(1);
    expect(announce).toHaveBeenCalledWith('Showing September 2026');
  });

  it('keeps the default words for labels passed as undefined', () => {
    const announce = jest
      .spyOn(AccessibilityInfo, 'announceForAccessibility')
      .mockImplementation(() => undefined);
    const lib = render(
      make({
        labels: {
          nextMonth: undefined,
          pageAnnouncement: undefined,
          previousMonth: 'Earlier',
          today: undefined,
        },
      }),
    );

    expect(lib.getByTestId('calendar-next').props.accessibilityLabel).toBe(
      'Next month',
    );
    expect(lib.getByTestId('calendar-prev').props.accessibilityLabel).toBe(
      'Earlier',
    );
    expect(
      lib.getByTestId(`calendar-day-${TODAY}`).props.accessibilityLabel,
    ).toMatch(/, Today$/);

    fireEvent.press(lib.getByTestId('calendar-next'));

    expect(announce).toHaveBeenCalledWith('September 2026');
  });

  it('keeps the default formatter for one passed as undefined', () => {
    const lib = render(
      make({
        formatters: {
          monthTitle: undefined,
          weekdayLabel: (date) => `w${date.getDay()}`,
        },
      }),
    );

    expect(lib.getByTestId('calendar-header-title').props.children).toBe(
      'August 2026',
    );
    expect(lib.getByText('w3', {includeHiddenElements: true})).toBeTruthy();
    expect(lib.getByText('24')).toBeTruthy();
  });

  it('makes the title a polite live region on the web', () => {
    jest.replaceProperty(Platform, 'OS', 'web');

    const lib = render(make());

    expect(
      lib.getByTestId('calendar-header-title').props.accessibilityLiveRegion,
    ).toBe('polite');
  });
});
