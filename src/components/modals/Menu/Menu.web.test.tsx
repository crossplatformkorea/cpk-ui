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

import {Text} from 'react-native';
import {Menu, type MenuItem} from './Menu';
import {ThemeProvider} from '../../../providers/ThemeProvider';

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean | undefined;
}

describe('[Menu] web', () => {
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
  const open = async (
    items: MenuItem[],
    onDismiss: () => void = jest.fn(),
  ): Promise<void> => {
    await act(async () => {
      root.render(
        <ThemeProvider>
          <Menu
            accessibilityLabel="Project actions"
            items={items}
            onDismiss={onDismiss}
            visible
          >
            <Text>More</Text>
          </Menu>
        </ThemeProvider>,
      );
    });
  };

  // The modal renders in a portal, outside the container.
  const item = (index: number): HTMLElement => {
    const element =
      document.querySelectorAll<HTMLElement>('[role="menuitem"]')[index];

    if (!element) throw new Error(`No menu item ${index}`);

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

  it('chooses an action once on the Space key and keeps the page from scrolling', async () => {
    const onDismiss = jest.fn();
    const rename = jest.fn();

    await open([{text: 'Rename', onPress: rename}, {text: 'Share'}], onDismiss);

    const event = keyDown(item(0), ' ');

    expect(onDismiss).toHaveBeenCalledTimes(1);
    expect(rename).toHaveBeenCalledTimes(1);
    expect(event.defaultPrevented).toBe(true);
  });

  it('does not choose a disabled action on the Space key', async () => {
    const onDismiss = jest.fn();
    const archive = jest.fn();

    await open(
      [{text: 'Archive', disabled: true, onPress: archive}],
      onDismiss,
    );
    keyDown(item(0), ' ');

    expect(onDismiss).not.toHaveBeenCalled();
    expect(archive).not.toHaveBeenCalled();
  });

  it('keeps the arrow keys beside Space, in one key handler', async () => {
    const onDismiss = jest.fn();

    await open(
      [{text: 'Rename'}, {text: 'Archive', disabled: true}, {text: 'Delete'}],
      onDismiss,
    );
    act(() => item(0).focus());

    const event = keyDown(item(0), 'ArrowDown');

    // The disabled action is skipped.
    expect(document.activeElement).toBe(item(2));
    expect(event.defaultPrevented).toBe(true);
    expect(onDismiss).not.toHaveBeenCalled();
  });

  it('leaves a key that is neither alone', async () => {
    const onDismiss = jest.fn();

    await open([{text: 'Rename'}], onDismiss);

    const event = keyDown(item(0), 'a');

    expect(onDismiss).not.toHaveBeenCalled();
    expect(event.defaultPrevented).toBe(false);
  });
});
