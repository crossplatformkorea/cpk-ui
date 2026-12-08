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

import {Chip} from './Chip';
import {ThemeProvider} from '../../../providers/ThemeProvider';

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean | undefined;
}

describe('[Chip] web', () => {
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

  it('takes clicks in a 44 point band around both buttons', async () => {
    const onPress = jest.fn();
    const onClose = jest.fn();

    await show(<Chip onClose={onClose} onPress={onPress} text="Design" />);

    const pressTarget = find(
      '[data-testid="chip-press"] [data-testid="touch-target-overhang"]',
    );
    const closeTarget = find(
      '[data-testid="chip-close"] [data-testid="touch-target-overhang"]',
    );

    // The buttons are 30 points tall inside the borders of the pill.
    expect(pressTarget.style.top).toBe('-7px');
    expect(pressTarget.style.bottom).toBe('-7px');
    expect(closeTarget.style.top).toBe('-7px');
    expect(closeTarget.style.bottom).toBe('-7px');
    // The remove button takes nothing from the chip body beside it.
    expect(closeTarget.style.left).toBe('0px');
    expect(closeTarget.style.right).toBe('0px');

    act(() => pressTarget.click());
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();

    act(() => closeTarget.click());
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('does not clip the band', async () => {
    await show(<Chip onPress={jest.fn()} text="Design" />);

    // react-native-web writes `overflow` as its two axes.
    ['[data-testid="chip"]', '[data-testid="chip-press"]'].forEach(
      (selector) => {
        const style = getComputedStyle(find(selector));

        expect(style.overflowX).not.toBe('hidden');
        expect(style.overflowY).not.toBe('hidden');
      },
    );
  });
});
