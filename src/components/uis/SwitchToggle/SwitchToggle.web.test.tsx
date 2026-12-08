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

import {SwitchToggle, type SwitchToggleProps} from './SwitchToggle';
import {ThemeProvider} from '../../../providers/ThemeProvider';

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean | undefined;
}

describe('[SwitchToggle] web', () => {
  let container: HTMLDivElement;
  let root: Root;
  const handlePress = jest.fn();

  beforeAll(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  });

  beforeEach(() => {
    handlePress.mockClear();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  const show = async (
    props: Partial<SwitchToggleProps> = {},
  ): Promise<HTMLElement> => {
    // The reduced-motion setting arrives in a promise right after the mount.
    await act(async () => {
      root.render(
        <ThemeProvider>
          <SwitchToggle
            accessibilityLabel="Notifications"
            isOn={false}
            onPress={handlePress}
            {...props}
          />
        </ThemeProvider>,
      );
    });

    const toggle = container.querySelector<HTMLElement>('[role="switch"]');

    if (!toggle) throw new Error('No switch was rendered');

    return toggle;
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
    const toggle = await show();
    const event = keyDown(toggle, ' ');

    expect(handlePress).toHaveBeenCalledTimes(1);
    expect(event.defaultPrevented).toBe(true);
  });

  it('does not toggle on a key that is not a press', async () => {
    keyDown(await show(), 'a');

    expect(handlePress).not.toHaveBeenCalled();
  });

  it('is a tab stop that reports whether it is on', async () => {
    const toggle = await show({isOn: true});

    expect(toggle.tabIndex).toBe(0);
    expect(toggle.getAttribute('aria-checked')).toBe('true');
    expect(toggle.getAttribute('aria-label')).toBe('Notifications');
    expect(toggle.getAttribute('aria-disabled')).toBeNull();
  });

  it('takes no key and no focus while disabled', async () => {
    const toggle = await show({disabled: true});

    keyDown(toggle, ' ');
    act(() => toggle.click());

    expect(handlePress).not.toHaveBeenCalled();
    expect(toggle.getAttribute('aria-disabled')).toBe('true');
    expect(toggle.tabIndex).toBe(-1);
  });

  it.each([
    ['small', {top: '-10px', bottom: '-10px', left: '-2px', right: '-2px'}],
    ['medium', {top: '-7px', bottom: '-7px', left: '0px', right: '0px'}],
    ['large', {top: '-2px', bottom: '-2px', left: '0px', right: '0px'}],
  ] as const)(
    'overhangs the %s track to a 44 point pointer target',
    async (size, overhang) => {
      const toggle = await show({size});
      const target = toggle.querySelector<HTMLElement>(
        '[data-testid="touch-target-overhang"]',
      );

      if (!target) throw new Error('No pointer target was rendered');

      const style = getComputedStyle(target);

      expect(style.position).toBe('absolute');
      expect({
        top: style.top,
        bottom: style.bottom,
        left: style.left,
        right: style.right,
      }).toEqual(overhang);
      // The pressable must not clip the part that overhangs it.
      expect(getComputedStyle(toggle).overflow).not.toBe('hidden');
    },
  );

  it('adds no pointer target to a track that is large enough', async () => {
    const toggle = await show({size: 48});

    expect(
      toggle.querySelector('[data-testid="touch-target-overhang"]'),
    ).toBeNull();
  });
});
