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

// The web test project has no Expo runtime for the haptics of Button.
jest.mock('expo-haptics', () => ({impactAsync: jest.fn()}));
// Nor for the font of the caret icon.
jest.mock('../Icon/Icon', () => ({Icon: () => null}));

import {Select} from './Select';
import {ThemeProvider} from '../../../providers/ThemeProvider';

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean | undefined;
}

describe('[Select] web', () => {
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

  const release = (element: HTMLElement, key: string): void =>
    act(() => {
      element.dispatchEvent(new KeyboardEvent('keyup', {bubbles: true, key}));
    });

  const values = [
    {value: 'seoul', text: 'Seoul'},
    {value: 'busan', text: 'Busan'},
  ];

  it.each([' ', 'ArrowDown', 'ArrowUp'])(
    'opens the list with the "%s" key',
    async (key) => {
      await show(<Select label="City" values={values} />);
      const field = find('select-field');

      expect(field.getAttribute('aria-expanded')).toBe('false');

      const kept = press(field, key);

      // A Space that is still down would press the backdrop of the list.
      expect(field.getAttribute('aria-expanded')).toBe(String(key !== ' '));
      release(field, key);
      expect(field.getAttribute('aria-expanded')).toBe('true');
      // These keys scroll the page unless the field takes them.
      expect(kept).toBe(false);
    },
  );

  it('stays closed with the keyboard when disabled', async () => {
    await show(<Select disabled label="City" values={values} />);
    const field = find('select-field');

    press(field, ' ');
    release(field, ' ');

    expect(field.getAttribute('aria-expanded')).toBe('false');
  });

  it('tells assistive technology that its value is invalid', async () => {
    await show(<Select label="City" values={values} />);
    expect(find('select-field').hasAttribute('aria-invalid')).toBe(false);

    await show(<Select error="Choose a city" label="City" values={values} />);
    expect(find('select-field').getAttribute('aria-invalid')).toBe('true');
  });
});
