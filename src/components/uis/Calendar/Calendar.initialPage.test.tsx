import * as React from 'react';
import {render} from '@testing-library/react-native';

import {createComponent} from '../../../../test/testUtils';
import {Calendar} from './Calendar';

/** Injected so nothing in the suite depends on the wall clock. */
const TODAY = '2026-08-24';

const title = (lib: ReturnType<typeof render>): string =>
  lib.getByTestId('calendar-header-title').props.children;

describe('[Calendar] first page', () => {
  it('opens on the month of a controlled value', () => {
    const lib = render(
      createComponent(
        <Calendar
          locale="en-US"
          paging="none"
          today={TODAY}
          value="2026-03-12"
        />,
      ),
    );

    expect(title(lib)).toBe('March 2026');
    expect(
      lib.getByTestId('calendar-day-2026-03-12').props.accessibilityState
        .selected,
    ).toBe(true);
  });

  it('opens on the month of a controlled Date value', () => {
    const lib = render(
      createComponent(
        <Calendar
          locale="en-US"
          paging="none"
          today={TODAY}
          value={new Date(2027, 0, 5)}
        />,
      ),
    );

    expect(title(lib)).toBe('January 2027');
  });

  it('prefers defaultMonth to the value', () => {
    const lib = render(
      createComponent(
        <Calendar
          defaultMonth="2026-05"
          locale="en-US"
          paging="none"
          today={TODAY}
          value="2026-03-12"
        />,
      ),
    );

    expect(title(lib)).toBe('May 2026');
  });

  it('opens on the month of today for a cleared value', () => {
    const lib = render(
      createComponent(
        <Calendar locale="en-US" paging="none" today={TODAY} value={null} />,
      ),
    );

    expect(title(lib)).toBe('August 2026');
  });

  it('does not turn the page when the value changes later', () => {
    const make = (value: string): React.JSX.Element =>
      createComponent(
        <Calendar locale="en-US" paging="none" today={TODAY} value={value} />,
      );
    const lib = render(make('2026-03-12'));

    lib.rerender(make('2026-06-01'));

    expect(title(lib)).toBe('March 2026');
  });
});
