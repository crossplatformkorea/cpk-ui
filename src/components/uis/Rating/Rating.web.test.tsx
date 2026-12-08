/**
 * @jest-environment jsdom
 */
// This file runs in jsdom; the project `lib` has no DOM types.
/// <reference lib="dom" />
/// <reference lib="dom.iterable" />
import React, {act} from 'react';
import {createRoot, type Root} from 'react-dom/client';

// Render through react-native-web, as a web build does.
jest.mock('react-native', () => jest.requireActual('react-native-web'));
// The web test project has no Expo runtime to load the icon font.
jest.mock('expo-font', () => ({
  isLoaded: jest.fn().mockReturnValue(true),
  loadAsync: jest.fn().mockResolvedValue(true),
}));

import {Rating, type RatingProps} from './Rating';
import {ThemeProvider} from '../../../providers/ThemeProvider';

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean | undefined;
}

describe('[Rating] web', () => {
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

  const show = (props: RatingProps = {}): HTMLElement => {
    act(() => {
      root.render(
        <ThemeProvider>
          <Rating {...props} />
        </ThemeProvider>,
      );
    });

    const group = container.querySelector<HTMLElement>('[role="group"]');

    if (!group) throw new Error('No rating group was rendered');

    return group;
  };

  const steps = (group: HTMLElement): HTMLElement[] => [
    ...group.querySelectorAll<HTMLElement>('[role="button"]'),
  ];

  it('is a group named by its label and the current score', () => {
    const group = show({accessibilityLabel: 'Order rating', initialRating: 4});

    expect(group.getAttribute('aria-label')).toBe('Order rating, 4 out of 5');
    // A group has no value text on the web.
    expect(group.getAttribute('aria-valuetext')).toBeNull();

    act(() => steps(group)[0]?.click());

    expect(group.getAttribute('aria-label')).toBe('Order rating, 0.5 out of 5');
  });

  it('is named by the score alone without a label', () => {
    const group = show({
      initialRating: 2,
      labels: {value: (value, max) => `${value} of ${max} stars`},
    });

    expect(group.getAttribute('aria-label')).toBe('2 of 5 stars');
  });

  it('names each step and marks the current one as pressed', () => {
    const group = show({initialRating: 1});
    const [half, one] = steps(group);

    expect(steps(group)).toHaveLength(10);
    expect(half?.getAttribute('aria-label')).toBe('Rate 0.5 out of 5');
    expect(half?.getAttribute('aria-pressed')).toBe('false');
    expect(one?.getAttribute('aria-label')).toBe('Rate 1 out of 5');
    expect(one?.getAttribute('aria-pressed')).toBe('true');
  });

  it('overhangs every step in a row to a 44 point tall pointer target', () => {
    const group = show();
    const targets = [
      ...group.querySelectorAll<HTMLElement>(
        '[role="button"] > [data-testid="touch-target-overhang"]',
      ),
    ];

    expect(targets).toHaveLength(10);
    for (const target of targets) {
      const style = getComputedStyle(target);

      expect(style.position).toBe('absolute');
      expect([style.top, style.bottom, style.left, style.right]).toEqual([
        '-10px',
        '-10px',
        '0px',
        '0px',
      ]);
    }
    for (const step of steps(group)) {
      // The step must not clip the part that overhangs it.
      expect(getComputedStyle(step).overflow).not.toBe('hidden');
    }
  });

  it('adds no pointer target to a half step in a column', () => {
    const group = show({direction: 'vertical'});

    expect(
      group.querySelectorAll('[data-testid="touch-target-overhang"]'),
    ).toHaveLength(0);
  });

  it('dims a disabled rating and takes its steps out of the tab order', () => {
    const onRatingUpdate = jest.fn();
    const group = show({disabled: true, onRatingUpdate});

    act(() => steps(group)[4]?.click());

    expect(onRatingUpdate).not.toHaveBeenCalled();
    expect(getComputedStyle(group).opacity).toBe('0.55');
    for (const step of steps(group)) {
      expect(step.getAttribute('aria-disabled')).toBe('true');
      expect(step.tabIndex).toBe(-1);
    }
  });
});
