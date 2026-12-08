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
  // react-native-web reads the reduced-motion setting and the color scheme
  // from `matchMedia` once, when it loads. jsdom has none, and a browser
  // always does.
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

import {Pressable, Text} from 'react-native';
import {BottomSheet} from './BottomSheet';
import {ThemeProvider} from '../../../providers/ThemeProvider';

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean | undefined;
}

describe('[BottomSheet] web', () => {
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

  const open = (dismissible: boolean): void => {
    act(() => {
      root.render(
        <ThemeProvider>
          <BottomSheet
            accessibilityLabel="Share options"
            dismissible={dismissible}
            onDismiss={jest.fn()}
            visible
          >
            <Pressable role="button">
              <Text>Copy link</Text>
            </Pressable>
          </BottomSheet>
        </ThemeProvider>,
      );
    });
  };

  const closeArea = (): HTMLElement => {
    const node = document.querySelector<HTMLElement>(
      '[data-testid="bottom-sheet-backdrop"]',
    );

    if (!node) throw new Error('no close area');

    return node;
  };

  it('offers the area outside as a button that closes the sheet', () => {
    open(true);

    expect(closeArea().getAttribute('role')).toBe('button');
    expect(closeArea().getAttribute('aria-label')).toBe('Close');
    expect(closeArea().getAttribute('tabindex')).toBe('0');
  });

  it('leaves no button outside a sheet that cannot be dismissed', () => {
    open(false);

    expect(closeArea().hasAttribute('role')).toBe(false);
    expect(closeArea().hasAttribute('aria-label')).toBe(false);
    expect(closeArea().hasAttribute('tabindex')).toBe(false);
    expect(closeArea().getAttribute('aria-hidden')).toBe('true');
  });

  it('puts focus on the first control of a sheet that cannot be dismissed', () => {
    open(false);

    expect(document.activeElement?.textContent).toBe('Copy link');
  });
});
