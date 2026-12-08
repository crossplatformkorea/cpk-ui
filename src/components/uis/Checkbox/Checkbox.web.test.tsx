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

import {Checkbox} from './Checkbox';
import {ThemeProvider} from '../../../providers/ThemeProvider';

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean | undefined;
}

describe('[Checkbox] web', () => {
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

  it('toggles once on the Space key and keeps the page from scrolling', async () => {
    const onPress = jest.fn();

    await show(<Checkbox onPress={onPress} text="Accept terms" />);

    const event = keyDown(find('[role="checkbox"]'), ' ');

    expect(onPress).toHaveBeenCalledTimes(1);
    expect(event.defaultPrevented).toBe(true);
  });

  it('does not toggle on a key that is not a press', async () => {
    const onPress = jest.fn();

    await show(<Checkbox onPress={onPress} text="Accept terms" />);
    keyDown(find('[role="checkbox"]'), 'a');

    expect(onPress).not.toHaveBeenCalled();
  });

  it('is a named tab stop that reports whether it is checked', async () => {
    await show(<Checkbox checked onPress={jest.fn()} text="Accept terms" />);

    const checkbox = find('[role="checkbox"]');

    expect(checkbox.tabIndex).toBe(0);
    expect(checkbox.getAttribute('aria-checked')).toBe('true');
    expect(checkbox.getAttribute('aria-label')).toBe('Accept terms');
  });

  it('takes no key and no click while disabled', async () => {
    const onPress = jest.fn();

    await show(<Checkbox disabled onPress={onPress} text="Accept terms" />);

    const checkbox = find('[role="checkbox"]');

    keyDown(checkbox, ' ');
    act(() => checkbox.click());

    expect(onPress).not.toHaveBeenCalled();
    expect(checkbox.getAttribute('aria-disabled')).toBe('true');
  });

  it('takes a click on the area that extends it to 44 points', async () => {
    const onPress = jest.fn();

    await show(<Checkbox onPress={onPress} text="Accept terms" />);

    const target = find(
      '[role="checkbox"] [data-testid="touch-target-overhang"]',
    );

    expect(target.style.top).toBe('-6px');
    expect(target.style.bottom).toBe('-6px');

    act(() => target.click());

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('extends a row whose padding `styles.container` removes by the full shortfall', async () => {
    await show(
      <Checkbox styles={{container: {padding: 0}}} text="Accept terms" />,
    );

    const row = find('[data-testid="cpk-ui-checkbox"]').parentElement;
    const target = find(
      '[role="checkbox"] [data-testid="touch-target-overhang"]',
    );

    // The row is the 20 point box alone, so 12 points on each side make 44.
    expect(row && getComputedStyle(row).paddingTop).toBe('0px');
    expect(target.style.top).toBe('-12px');
    expect(target.style.bottom).toBe('-12px');
  });
});
