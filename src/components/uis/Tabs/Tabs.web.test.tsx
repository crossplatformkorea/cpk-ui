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

import {Tabs} from './Tabs';
import {ThemeProvider} from '../../../providers/ThemeProvider';

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean | undefined;
}

describe('[Tabs] web', () => {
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

  const find = (testID: string): HTMLElement => {
    const element = document.querySelector<HTMLElement>(
      `[data-testid="${testID}"]`,
    );

    if (!element) throw new Error(`Nothing has the test id ${testID}`);

    return element;
  };

  /** Presses a key on an element and answers whether the page keeps it. */
  const press = (element: HTMLElement, key: string): boolean => {
    let kept = true;

    act(() => {
      kept = element.dispatchEvent(
        new KeyboardEvent('keydown', {bubbles: true, cancelable: true, key}),
      );
    });

    return kept;
  };

  const values = [
    {value: 'overview', text: 'Overview', disabled: true},
    {value: 'activity', text: 'Activity'},
    {value: 'settings', text: 'Settings'},
  ];
  const tabStops = (): string[] =>
    [...container.querySelectorAll('[role="tab"][tabindex="0"]')].map(
      (tab) => tab.textContent ?? '',
    );

  it('has one tab stop, the selected tab', async () => {
    await show(<Tabs selectedValue="settings" values={values} />);

    expect(tabStops()).toEqual(['Settings']);
  });

  it.each([
    ['matches no tab', 'unknown'],
    ['is disabled', 'overview'],
  ])(
    'can be reached with the Tab key when the selection %s',
    async (_name, selectedValue) => {
      await show(<Tabs selectedValue={selectedValue} values={values} />);

      expect(tabStops()).toEqual(['Activity']);
    },
  );

  it('selects the focused tab with Space', async () => {
    const onValueChange = jest.fn();

    await show(
      <Tabs
        onValueChange={onValueChange}
        selectedValue="unknown"
        values={values}
      />,
    );
    const kept = press(find('tabs-tab-activity'), ' ');

    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenCalledWith('activity');
    // Space scrolls the page unless the tab takes it.
    expect(kept).toBe(false);
  });
});
