/**
 * @jest-environment jsdom
 */
// This file runs in jsdom; the project `lib` has no DOM types.
/// <reference lib="dom" />
/// <reference lib="dom.iterable" />
import React, {act, type ReactNode} from 'react';
import {createRoot, type Root} from 'react-dom/client';

// Render through react-native-web, as a web build does.
jest.mock('react-native', () => jest.requireActual('react-native-web'));
// The web test project has no Expo runtime: none for the haptics of the
// buttons, and none to load their icon font.
jest.mock('expo-haptics', () => ({impactAsync: jest.fn()}));
jest.mock('expo-font', () => ({
  isLoaded: jest.fn().mockReturnValue(true),
  loadAsync: jest.fn().mockResolvedValue(true),
}));

import {Pressable, Text} from 'react-native';
import {IconButton} from '../IconButton/IconButton';
import {Tooltip} from './Tooltip';
import {ThemeProvider} from '../../../providers/ThemeProvider';

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean | undefined;
}

describe('[Tooltip] web', () => {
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

  const mount = (children: ReactNode): void => {
    act(() => {
      root.render(
        <ThemeProvider>
          <Tooltip text="Copy link">{children}</Tooltip>
        </ThemeProvider>,
      );
    });
  };

  const wrapper = (): HTMLElement => {
    const node = container.querySelector<HTMLElement>(
      '[data-testid="tooltip-anchor"]',
    );

    if (!node) throw new Error('no wrapper');

    return node;
  };

  const bubble = (): HTMLElement | null =>
    container.querySelector<HTMLElement>('[role="tooltip"]');

  const focus = (node: HTMLElement): void => {
    act(() => node.focus());
  };

  const blur = (node: HTMLElement): void => {
    act(() => node.blur());
  };

  it('describes the focused button, not the wrapper around it', () => {
    mount(<IconButton accessibilityLabel="Copy link" icon="Link" />);

    const button = container.querySelector<HTMLElement>('button');

    if (!button) throw new Error('no button');

    expect(button.hasAttribute('aria-describedby')).toBe(false);

    focus(button);

    expect(bubble()?.textContent).toBe('Copy link');
    expect(bubble()?.id).toBeTruthy();
    expect(button.getAttribute('aria-describedby')).toBe(bubble()?.id);
    expect(wrapper().hasAttribute('aria-describedby')).toBe(false);

    blur(button);

    expect(bubble()).toBeNull();
    expect(button.hasAttribute('aria-describedby')).toBe(false);
  });

  it('describes the element that has focus when there are several', () => {
    mount(
      <>
        <Pressable role="button">
          <Text>First</Text>
        </Pressable>
        <Pressable role="button">
          <Text>Second</Text>
        </Pressable>
      </>,
    );

    const [first, second] = container.querySelectorAll<HTMLElement>('button');

    focus(second);

    expect(second.getAttribute('aria-describedby')).toBe(bubble()?.id);
    expect(first.hasAttribute('aria-describedby')).toBe(false);
  });

  it('keeps a description the element already has', () => {
    mount(
      <Pressable aria-describedby="hint" role="button">
        <Text>Save</Text>
      </Pressable>,
    );

    const button = container.querySelector<HTMLElement>('button');

    if (!button) throw new Error('no button');

    focus(button);

    expect(button.getAttribute('aria-describedby')).toBe(
      `hint ${bubble()?.id}`,
    );

    blur(button);

    expect(button.getAttribute('aria-describedby')).toBe('hint');
  });

  it('describes the wrapper when nothing inside takes focus', () => {
    jest.useFakeTimers();
    mount(<Text>icon</Text>);

    // No element to focus: the pointer is what shows this tooltip. React
    // reads the pointer entering from a `pointerover` that comes from outside.
    act(() => {
      wrapper().dispatchEvent(
        new MouseEvent('pointerover', {
          bubbles: true,
          relatedTarget: document.body,
        }),
      );
    });
    act(() => {
      jest.advanceTimersByTime(300);
    });

    expect(bubble()).not.toBeNull();
    expect(wrapper().getAttribute('aria-describedby')).toBe(bubble()?.id);
    jest.useRealTimers();
  });
});
