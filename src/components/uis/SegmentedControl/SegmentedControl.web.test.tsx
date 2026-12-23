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

import {SegmentedControl} from './SegmentedControl';
import {ThemeProvider} from '../../../providers/ThemeProvider';

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean | undefined;
}

describe('[SegmentedControl] web', () => {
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
  });

  // The reduced-motion setting arrives in a promise right after the mount.
  const show = async (element: React.ReactElement): Promise<void> => {
    await act(async () => {
      root.render(<ThemeProvider>{element}</ThemeProvider>);
    });
  };

  const find = (selector: string): HTMLElement => {
    const element = container.querySelector<HTMLElement>(selector);

    if (!element) throw new Error(`Nothing matches ${selector}`);

    return element;
  };

  const values = [
    {value: 'day', text: 'Day'},
    {value: 'week', text: 'Week'},
  ];

  it('is a named group of buttons with `accessibilityLabel`', async () => {
    await show(
      <SegmentedControl
        accessibilityLabel="Period"
        selectedValue="day"
        testID="control"
        values={values}
      />,
    );

    const control = find('[data-testid="control"]');
    const segments = control.querySelectorAll<HTMLElement>('[role="button"]');

    expect(control.getAttribute('role')).toBe('group');
    expect(control.getAttribute('aria-label')).toBe('Period');
    expect(segments).toHaveLength(2);
    expect(segments[0].getAttribute('aria-pressed')).toBe('true');
    expect(segments[1].getAttribute('aria-label')).toBe('Week');
  });

  it('is a tab list of tabs with `role="tablist"`', async () => {
    await show(
      <SegmentedControl
        accessibilityLabel="Period"
        role="tablist"
        selectedValue="day"
        testID="control"
        values={values}
        variant="capsule"
      />,
    );

    const control = find('[data-testid="control"]');
    const tabs = control.querySelectorAll<HTMLElement>('[role="tab"]');

    expect(control.getAttribute('role')).toBe('tablist');
    expect(control.getAttribute('aria-label')).toBe('Period');
    expect(tabs).toHaveLength(2);
    expect(tabs[0].getAttribute('aria-selected')).toBe('true');
    expect(tabs[1].getAttribute('aria-selected')).toBe('false');
    // A tab is selected, not pressed.
    expect(tabs[0].hasAttribute('aria-pressed')).toBe(false);
    expect(control.querySelectorAll('[role="button"]')).toHaveLength(0);
  });

  it('selects a tab with Space, as it does a button', async () => {
    const onValueChange = jest.fn();

    await show(
      <SegmentedControl
        onValueChange={onValueChange}
        role="tablist"
        selectedValue="day"
        values={values}
      />,
    );
    const space = new KeyboardEvent('keydown', {
      bubbles: true,
      cancelable: true,
      key: ' ',
    });

    act(() => {
      find('[data-testid="segment-1"]').dispatchEvent(space);
    });

    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenCalledWith('week');
    // Space scrolls the page unless the tab takes it.
    expect(space.defaultPrevented).toBe(true);
  });

  it('rounds the outer corners in a right-to-left document', async () => {
    document.documentElement.dir = 'rtl';

    try {
      await show(<SegmentedControl selectedValue="day" values={values} />);
      const first = getComputedStyle(find('[data-testid="segment-0"]'));
      const last = getComputedStyle(find('[data-testid="segment-1"]'));

      // The first segment is the rightmost one there.
      expect(first.borderTopRightRadius).toBe('7px');
      expect(first.borderTopLeftRadius).toBe('0px');
      expect(last.borderTopLeftRadius).toBe('7px');
      expect(last.borderTopRightRadius).toBe('0px');
      // The line sits between the two, not on the edge of the control.
      expect(first.borderLeftWidth).toBe('1px');
      expect(first.borderRightWidth).toBe('0px');
    } finally {
      document.documentElement.dir = '';
    }
  });

  it('draws the selected capsule inside its segment', async () => {
    await show(
      <SegmentedControl
        selectedValue="day"
        testID="control"
        values={values}
        variant="capsule"
      />,
    );

    const selected = find('[data-testid="segment-capsule-0"]');

    expect(getComputedStyle(selected).height).toBe('36px');
    expect(getComputedStyle(selected).backgroundColor).not.toBe(
      getComputedStyle(find('[data-testid="segment-capsule-1"]'))
        .backgroundColor,
    );
    expect(find('[data-testid="segment-0"]').getAttribute('aria-pressed')).toBe(
      'true',
    );
  });

  it('has no role without a label', async () => {
    await show(
      <SegmentedControl selectedValue="day" testID="control" values={values} />,
    );

    expect(find('[data-testid="control"]').getAttribute('role')).toBeNull();
  });

  it('dims a disabled control and reports its segments as disabled', async () => {
    const onValueChange = jest.fn();

    await show(
      <SegmentedControl
        disabled
        onValueChange={onValueChange}
        selectedValue="day"
        testID="control"
        values={values}
      />,
    );

    const segment = find('[data-testid="segment-1"]');

    act(() => segment.click());

    expect(onValueChange).not.toHaveBeenCalled();
    expect(segment.getAttribute('aria-disabled')).toBe('true');
    expect(getComputedStyle(find('[data-testid="control"]')).opacity).toBe(
      '0.55',
    );
  });

  // react-native-web writes `overflow` as its two axes.
  const clips = (element: HTMLElement | null): boolean =>
    !element ||
    getComputedStyle(element).overflowX === 'hidden' ||
    getComputedStyle(element).overflowY === 'hidden';

  it('does not clip the area that extends its segments', async () => {
    await show(
      <SegmentedControl selectedValue="day" testID="control" values={values} />,
    );

    expect(clips(find('[data-testid="control"]'))).toBe(false);
    expect(clips(find('[data-testid="segment-0"]').parentElement)).toBe(false);
  });
});
