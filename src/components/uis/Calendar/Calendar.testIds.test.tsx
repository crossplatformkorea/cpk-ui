import * as React from 'react';
import {View} from 'react-native';
import {render} from '@testing-library/react-native';
import {getByGestureTestId} from 'react-native-gesture-handler/jest-utils';

import {createComponent} from '../../../../test/testUtils';
import {Calendar} from './Calendar';

/** Injected so nothing in the suite depends on the wall clock. */
const TODAY = '2026-08-24';

/** Every id a calendar gives its parts, after the id of the calendar. */
const PART_IDS = [
  '',
  '-header',
  '-header-title',
  '-prev',
  '-next',
  '-weekday-row',
  '-weekday-0',
  '-weekday-6',
  '-pager',
  '-page-2026-08',
  '-week-2026-08-23',
  '-day-2026-08-24',
  '-day-2026-07-26-spacer',
];

const hidden = {includeHiddenElements: true};

describe('[Calendar] test ids', () => {
  it('keeps the ids of a calendar without a testID', () => {
    const lib = render(
      createComponent(
        <Calendar
          month="2026-08"
          showOutsideDays={false}
          today={TODAY}
          weekStart={0}
        />,
      ),
    );

    for (const part of PART_IDS) {
      expect(lib.getAllByTestId(`calendar${part}`, hidden)).toHaveLength(1);
    }

    expect(getByGestureTestId('calendar-pager-pan')).toBeTruthy();
  });

  it('derives the ids of the parts from the testID', () => {
    const lib = render(
      createComponent(
        <Calendar
          month="2026-08"
          showOutsideDays={false}
          testID="check-in"
          today={TODAY}
          weekStart={0}
        />,
      ),
    );

    for (const part of PART_IDS) {
      expect(lib.getAllByTestId(`check-in${part}`, hidden)).toHaveLength(1);
      expect(lib.queryByTestId(`calendar${part}`, hidden)).toBeNull();
    }

    expect(getByGestureTestId('check-in-pager-pan')).toBeTruthy();
  });

  it('keeps the header id around a custom header', () => {
    const lib = render(
      createComponent(
        <Calendar
          month="2026-08"
          paging="none"
          renderHeader={() => <View />}
          testID="check-in"
          today={TODAY}
        />,
      ),
    );

    expect(lib.getByTestId('check-in-header')).toBeTruthy();
  });

  it('tells two calendars on one screen apart', () => {
    const lib = render(
      createComponent(
        <View>
          <Calendar
            month="2026-08"
            paging="none"
            testID="check-in"
            today={TODAY}
          />
          <Calendar
            month="2026-08"
            paging="none"
            testID="check-out"
            today={TODAY}
          />
        </View>,
      ),
    );

    expect(lib.getAllByTestId('check-in-day-2026-08-24')).toHaveLength(1);
    expect(lib.getAllByTestId('check-out-day-2026-08-24')).toHaveLength(1);
    expect(lib.getAllByTestId('check-in-next')).toHaveLength(1);
    expect(lib.getAllByTestId('check-out-next')).toHaveLength(1);
  });
});
