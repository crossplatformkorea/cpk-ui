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
  // react-native-web and Reanimated read the reduced-motion setting from
  // `matchMedia` when they load. jsdom has none, and a browser always does.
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

import OnboardingPager from './PageIndicator.example';
import {ThemeProvider} from '../../../providers/ThemeProvider';

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean | undefined;
}

describe('[PageIndicator] usage example on the web', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeAll(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  });

  beforeEach(() => {
    jest.useFakeTimers();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    jest.useRealTimers();
  });

  it('follows the pager, which sends no event when a scroll ends', () => {
    act(() => {
      root.render(
        <ThemeProvider>
          <OnboardingPager />
        </ThemeProvider>,
      );
    });

    const indicator = container.querySelector('[role="progressbar"]');
    const pager = container.querySelector<HTMLElement>('[tabindex="0"]');

    if (!indicator || !pager) throw new Error('the example did not render');

    expect(indicator.getAttribute('aria-valuenow')).toBe('1');
    expect(indicator.getAttribute('aria-valuetext')).toBe('1 / 3');

    // Each page of the example is 280 points wide: this is the third page.
    pager.scrollLeft = 560;
    act(() => {
      pager.dispatchEvent(new Event('scroll', {bubbles: true}));
      // react-native-web reports the last position 100 ms after the scroll.
      jest.advanceTimersByTime(200);
    });

    expect(indicator.getAttribute('aria-valuenow')).toBe('3');
    expect(indicator.getAttribute('aria-valuetext')).toBe('3 / 3');
  });
});
