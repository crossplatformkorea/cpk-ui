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

  // The pointer shows the tooltip without moving focus. React reads the
  // pointer entering from a `pointerover` that comes from outside.
  const hover = (): void => {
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
  };

  const describedBy = (node: Element | null): string | null =>
    node?.getAttribute('aria-describedby') ?? null;

  it('describes the wrapper when nothing inside takes focus', () => {
    jest.useFakeTimers();
    mount(<Text>icon</Text>);

    // No element to focus: the pointer is what shows this tooltip.
    hover();

    expect(bubble()).not.toBeNull();
    expect(wrapper().getAttribute('aria-describedby')).toBe(bubble()?.id);
    jest.useRealTimers();
  });

  describe('shown by the pointer', () => {
    beforeEach(() => jest.useFakeTimers());
    afterEach(() => jest.useRealTimers());

    it('passes over elements that cannot take focus', () => {
      mount(
        <>
          <input name="token" type="hidden" />
          <input disabled name="locked" />
          <button disabled type="button">
            Locked
          </button>
          <select disabled name="choice" />
          <textarea disabled name="notes" />
          <span tabIndex={-1}>Skipped by Tab</span>
          <Pressable disabled role="button">
            <Text>Disabled</Text>
          </Pressable>
          <Pressable aria-label="Copy" role="button">
            <Text>Copy</Text>
          </Pressable>
        </>,
      );

      hover();

      const described = container.querySelectorAll('[aria-describedby]');

      expect(described).toHaveLength(1);
      expect(described[0].getAttribute('aria-label')).toBe('Copy');
      expect(describedBy(described[0])).toBe(bubble()?.id);
    });

    it('describes the wrapper when no element inside can take focus', () => {
      mount(
        <>
          <input name="token" type="hidden" />
          <button disabled type="button">
            Locked
          </button>
        </>,
      );

      hover();

      expect(describedBy(wrapper())).toBe(bubble()?.id);
      expect(container.querySelectorAll('[aria-describedby]')).toHaveLength(1);
    });

    it.each([
      ['a link', 'a', <a href="https://example.com">Docs</a>],
      ['a field', 'input', <input name="query" />],
      ['a list', 'select', <select name="choice" />],
      ['a text area', 'textarea', <textarea name="notes" />],
      ['an element with a tab stop', 'span', <span tabIndex={0}>Stop</span>],
    ])('describes %s', (_name, selector, element) => {
      mount(element);
      hover();

      expect(describedBy(container.querySelector(selector))).toBe(bubble()?.id);
      expect(wrapper().hasAttribute('aria-describedby')).toBe(false);
    });

    it('moves the description to the element that takes focus', () => {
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

      hover();

      expect(describedBy(first)).toBe(bubble()?.id);
      expect(describedBy(second)).toBeNull();

      // The tooltip is already showing, so focus does not show it again.
      focus(second);

      expect(describedBy(second)).toBe(bubble()?.id);
      expect(first.hasAttribute('aria-describedby')).toBe(false);

      focus(first);

      expect(describedBy(first)).toBe(bubble()?.id);
      expect(second.hasAttribute('aria-describedby')).toBe(false);

      blur(first);

      expect(bubble()).toBeNull();
      expect(container.querySelectorAll('[aria-describedby]')).toHaveLength(0);
    });

    it('keeps the description on the element when it takes focus itself', () => {
      mount(
        <Pressable aria-describedby="hint" role="button">
          <Text>Save</Text>
        </Pressable>,
      );

      const button = container.querySelector<HTMLElement>('button');

      if (!button) throw new Error('no button');

      hover();
      focus(button);

      // Once, not twice.
      expect(describedBy(button)).toBe(`hint ${bubble()?.id}`);
    });
  });

  describe('a description the element changes while the tooltip shows', () => {
    const save = (hint?: string): ReactNode => (
      <Pressable aria-describedby={hint} role="button">
        <Text>Save</Text>
      </Pressable>
    );

    const button = (): HTMLElement => {
      const node = container.querySelector<HTMLElement>('button');

      if (!node) throw new Error('no button');

      return node;
    };

    it('keeps a new value the element sets', () => {
      mount(save('hint'));
      focus(button());

      // The element replaces its description: React writes the attribute.
      mount(save('error'));
      expect(describedBy(button())).toBe('error');

      blur(button());

      expect(describedBy(button())).toBe('error');
    });

    it('removes only its own id from a longer list', () => {
      mount(save('hint'));
      focus(button());

      const id = bubble()?.id;

      button().setAttribute('aria-describedby', `error ${id}  hint  status`);
      blur(button());

      expect(describedBy(button())).toBe('error hint status');
    });

    it('leaves alone a description the element removed', () => {
      mount(save('hint'));
      focus(button());
      button().removeAttribute('aria-describedby');
      blur(button());

      expect(button().hasAttribute('aria-describedby')).toBe(false);
    });

    it('removes the attribute when only its own id is left', () => {
      mount(save('hint'));
      focus(button());
      button().setAttribute('aria-describedby', bubble()?.id ?? '');
      blur(button());

      expect(button().hasAttribute('aria-describedby')).toBe(false);
    });
  });
});
