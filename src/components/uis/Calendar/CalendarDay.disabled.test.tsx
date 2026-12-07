import React from 'react';
import {Platform} from 'react-native';
import {render} from '@testing-library/react-native';

import {createComponent} from '../../../../test/testUtils';
import {setDomAttribute} from '../../../utils/dom';
import {Calendar} from './Calendar';

jest.mock('../../../utils/dom', () => ({setDomAttribute: jest.fn()}));

const renderCalendar = (): void => {
  render(
    createComponent(
      <Calendar
        minDate="2026-08-10"
        month="2026-08"
        paging="none"
        today="2026-08-24"
      />,
    ),
  );
};

// What each call said about aria-disabled, in order.
const states = (): (string | undefined)[] =>
  jest
    .mocked(setDomAttribute)
    .mock.calls.filter(([, name]) => name === 'aria-disabled')
    .map(([, , value]) => value);

describe('[Calendar] disabled days on the web', () => {
  beforeEach(() => {
    jest.mocked(setDomAttribute).mockClear();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('puts aria-disabled on the day itself, since Pressable would drop the prop', () => {
    jest.replaceProperty(Platform, 'OS', 'web');
    renderCalendar();

    // August 1 to 9 and the July days before them are out of range.
    expect(states()).toContain('true');
    expect(states()).toContain(undefined);
    expect(states().filter((state) => state === 'true').length).toBeGreaterThan(
      8,
    );
  });

  it('leaves native views alone, where accessibilityState carries it', () => {
    renderCalendar();

    expect(setDomAttribute).not.toHaveBeenCalled();
  });
});
