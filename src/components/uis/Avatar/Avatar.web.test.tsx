/**
 * @jest-environment jsdom
 */
// This file runs in jsdom; the project `lib` has no DOM types.
/// <reference lib="dom" />
/// <reference lib="dom.iterable" />
import React, {act, type ReactElement} from 'react';
import {createRoot, type Root} from 'react-dom/client';
import axe from 'axe-core';

// Render through react-native-web, as a web build does.
jest.mock('react-native', () => jest.requireActual('react-native-web'));

import {ThemeProvider} from '../../../providers/ThemeProvider';
import {Avatar, type AvatarProps} from './Avatar';

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean | undefined;
}

describe('[Avatar] web', () => {
  let container: HTMLDivElement;
  let root: Root;

  const renderAvatar = async (props: AvatarProps): Promise<void> => {
    const tree: ReactElement = (
      <ThemeProvider>
        <Avatar {...props} />
      </ThemeProvider>
    );

    await act(async () => {
      root.render(tree);
    });
  };

  const button = (): HTMLElement => {
    const element = container.querySelector<HTMLElement>('[role="button"]');

    if (!element) throw new Error('The avatar rendered no button.');

    return element;
  };

  // The rule behind WCAG 2.5.3: visible text in a control is part of its name.
  const labelInName = async (): Promise<axe.AxeResults> =>
    axe.run(container, {
      runOnly: {type: 'rule', values: ['label-content-name-mismatch']},
    });

  beforeAll(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    // jsdom has no canvas. axe draws text on one to tell an icon ligature
    // from a word; this one reports every text as a plain word.
    jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(
      () =>
        ({
          canvas: {},
          measureText: (text: string) => ({width: 30 * text.length}),
          fillText: () => undefined,
          clearRect: () => undefined,
          getImageData: (_x: number, _y: number, w: number, h: number) => ({
            data: new Uint8ClampedArray(w * h * 4).fill(255),
          }),
        }) as never,
    );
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

  it.each<[string, AvatarProps]>([
    ['the name', {name: 'Ada Lovelace'}],
    [
      'a label',
      {name: 'Ada Lovelace', accessibilityLabel: 'Open your profile'},
    ],
  ])(
    'shows initials that are not text of the button named by %s',
    async (_name, props) => {
      await renderAvatar({...props, onPress: () => {}});

      expect(button().getAttribute('aria-label')).toBe(
        props.accessibilityLabel ?? props.name,
      );
      expect(button().textContent).toBe('');
      expect(
        container.querySelector('[data-testid="avatar-initials"]')?.textContent,
      ).toBe('AL');

      const result = await labelInName();

      expect(result.violations).toEqual([]);
      expect(result.incomplete).toEqual([]);
    },
  );

  it('still fails the rule for a button that holds its initials', async () => {
    // The check itself has to work in jsdom, or the test above proves nothing.
    await act(async () => {
      root.render(
        <button aria-label="Ada Lovelace" type="button">
          <span>AL</span>
        </button>,
      );
    });

    const result = await labelInName();

    expect(result.violations.map(({id}) => id)).toEqual([
      'label-content-name-mismatch',
    ]);
  });

  it('is pressed by a click on the button', async () => {
    const onPress = jest.fn();

    await renderAvatar({name: 'Ada Lovelace', onPress});
    act(() => button().click());

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('extends a small avatar to 44 points without clipping the overhang', async () => {
    await renderAvatar({
      name: 'Ada Lovelace',
      onPress: () => {},
      size: 'small',
    });

    const overhang = button().querySelector<HTMLElement>(
      '[data-testid="touch-target-overhang"]',
    );
    const frame = container.querySelector<HTMLElement>(
      '[data-testid="avatar-frame"]',
    );

    expect(overhang?.style.top).toBe('-6px');
    expect(overhang?.style.left).toBe('-6px');
    // react-native-web writes `overflow` as its two longhands.
    expect(frame && getComputedStyle(frame).overflowX).toBe('visible');
    expect(getComputedStyle(button()).overflowX).not.toBe('hidden');
  });

  it('names a button without a label by the fallback inside it', async () => {
    await renderAvatar({fallback: <span>Team</span>, onPress: () => {}});

    expect(button().hasAttribute('aria-label')).toBe(false);
    expect(button().textContent).toBe('Team');
  });

  it('dims the frame while the button is pressed', async () => {
    await renderAvatar({name: 'Ada Lovelace', onPress: () => {}});

    const frame = container.querySelector<HTMLElement>(
      '[data-testid="avatar-frame"]',
    );

    // react-native-web reports a press a moment after the pointer goes down.
    const settle = (): Promise<void> =>
      act(() => new Promise<void>((resolve) => setTimeout(resolve, 200)));

    button().dispatchEvent(
      new MouseEvent('mousedown', {bubbles: true, button: 0}),
    );
    await settle();
    expect(frame && getComputedStyle(frame).opacity).toBe('0.6');

    button().dispatchEvent(
      new MouseEvent('mouseup', {bubbles: true, button: 0}),
    );
    await settle();
    expect(frame && getComputedStyle(frame).opacity).not.toBe('0.6');
  });

  it('adds no overhang to a large avatar', async () => {
    await renderAvatar({
      name: 'Ada Lovelace',
      onPress: () => {},
      size: 'large',
    });

    expect(
      container.querySelector('[data-testid="touch-target-overhang"]'),
    ).toBeNull();
  });
});
