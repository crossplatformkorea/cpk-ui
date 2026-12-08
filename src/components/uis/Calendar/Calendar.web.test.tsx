/**
 * @jest-environment jsdom
 */
// This file runs in jsdom; the project `lib` has no DOM types.
/// <reference lib="dom" />
/// <reference lib="dom.iterable" />
import React, {act} from 'react';
import {createRoot, type Root} from 'react-dom/client';

// Render through react-native-web, as a web build does.
jest.mock('react-native', () => {
  // react-native-web reads the reduced-motion setting from `matchMedia` once,
  // when it loads. jsdom has none, and a browser always does.
  Object.defineProperty(globalThis, 'matchMedia', {
    value: () => ({
      matches: false,
      addEventListener: () => undefined,
      addListener: () => undefined,
      removeEventListener: () => undefined,
      removeListener: () => undefined,
    }),
  });

  return jest.requireActual('react-native-web');
});

// The web test project has no Expo runtime to load the icon font.
jest.mock('expo-font', () => ({
  isLoaded: jest.fn().mockReturnValue(true),
  loadAsync: jest.fn().mockResolvedValue(true),
}));

// The header arrows are IconButtons, which load the haptics module.
jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn().mockResolvedValue(undefined),
}));

import {ThemeProvider} from '../../../providers/ThemeProvider';
import {Calendar} from './Calendar';
import type {CalendarProps} from './types';

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean | undefined;
}

describe('[Calendar] web', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeAll(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  });

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    document.documentElement.dir = '';
  });

  // The reduced-motion setting arrives in a promise right after the mount.
  const show = async (props: Partial<CalendarProps> = {}): Promise<void> => {
    await act(async () => {
      root.render(
        <ThemeProvider>
          <Calendar
            defaultMonth="2026-08"
            locale="en-US"
            maxFontSizeMultiplier={1}
            size="regular"
            today="2026-08-05"
            {...props}
          />
        </ThemeProvider>,
      );
    });
  };

  const find = (testID: string): HTMLElement => {
    const element = container.querySelector<HTMLElement>(
      `[data-testid="${testID}"]`,
    );

    if (!element) throw new Error(`Nothing has the test id ${testID}`);

    return element;
  };

  /** The day in the visible month, not the copy a neighboring page mounts. */
  const day = (key: string): HTMLElement =>
    find(
      `calendar-page-${key.slice(0, 7)}"] [data-testid="calendar-day-${key}`,
    );

  const keyDown = (target: HTMLElement, key: string): KeyboardEvent => {
    const event = new KeyboardEvent('keydown', {
      key,
      bubbles: true,
      cancelable: true,
    });

    act(() => {
      target.dispatchEvent(event);
    });

    return event;
  };

  it('moves the focus of the browser with the arrow keys', async () => {
    await show();
    act(() => day('2026-08-05').focus());

    const event = keyDown(day('2026-08-05'), 'ArrowRight');

    expect(event.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(day('2026-08-06'));
    expect(day('2026-08-06').tabIndex).toBe(0);
    expect(day('2026-08-05').tabIndex).toBe(-1);

    keyDown(day('2026-08-06'), 'ArrowDown');

    expect(document.activeElement).toBe(day('2026-08-13'));
  });

  it('focuses the day on the page the keys turn to', async () => {
    await show();
    act(() => day('2026-08-05').focus());
    keyDown(day('2026-08-05'), 'PageDown');

    expect(find('calendar-header-title').textContent).toBe('September 2026');
    expect(document.activeElement).toBe(day('2026-09-05'));
  });

  it('swaps the horizontal arrows in a right-to-left document', async () => {
    document.documentElement.dir = 'rtl';

    await show();
    act(() => day('2026-08-05').focus());
    keyDown(day('2026-08-05'), 'ArrowLeft');

    expect(document.activeElement).toBe(day('2026-08-06'));
  });

  it('keeps the focus on a header arrow that turns the page', async () => {
    await show();

    const next = find('calendar-next');

    act(() => next.focus());
    act(() => next.click());

    expect(find('calendar-header-title').textContent).toBe('September 2026');
    expect(document.activeElement).toBe(next);
  });

  it('takes a click on the area that extends an arrow to 44 points', async () => {
    const onMonthChange = jest.fn();

    await show({onMonthChange});

    const target = find('calendar-next"] [data-testid="touch-target-overhang');

    // A 20 point arrow with 4 points of padding is 28 points across.
    expect(target.style.top).toBe('-8px');
    expect(target.style.left).toBe('-8px');

    act(() => target.click());

    expect(onMonthChange).toHaveBeenCalledTimes(1);
    expect(onMonthChange.mock.calls[0][1]).toBe('2026-09');
  });

  it('reads the title as a polite live region', async () => {
    await show();

    expect(find('calendar-header-title').getAttribute('aria-live')).toBe(
      'polite',
    );
  });

  it('does not scroll to a page past maxDate', async () => {
    await show({maxDate: '2026-08-20'});

    expect(
      container.querySelector('[data-testid="calendar-page-2026-09"]'),
    ).toBeNull();
    expect(find('calendar-page-2026-07')).toBeTruthy();
  });
});
