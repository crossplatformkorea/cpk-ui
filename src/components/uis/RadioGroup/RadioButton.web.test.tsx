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

import {RadioButton} from './RadioButton';
import {RadioGroup} from './RadioGroup';
import {ThemeProvider} from '../../../providers/ThemeProvider';

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean | undefined;
}

describe('[RadioButton] web', () => {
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

  it('selects once on the Space key and keeps the page from scrolling', async () => {
    const onPress = jest.fn();

    await show(<RadioButton label="Monthly" onPress={onPress} />);

    const event = keyDown(find('[role="radio"]'), ' ');

    expect(onPress).toHaveBeenCalledTimes(1);
    expect(event.defaultPrevented).toBe(true);
  });

  it('takes no key and no click while disabled', async () => {
    const onPress = jest.fn();

    await show(<RadioButton disabled label="Monthly" onPress={onPress} />);

    const radio = find('[role="radio"]');

    keyDown(radio, ' ');
    act(() => radio.click());

    expect(onPress).not.toHaveBeenCalled();
    expect(radio.getAttribute('aria-disabled')).toBe('true');
  });

  it('takes a click on the area that extends it to 44 points', async () => {
    const onPress = jest.fn();

    await show(<RadioButton label="Monthly" onPress={onPress} />);

    const target = find('[role="radio"] [data-testid="touch-target-overhang"]');

    expect(target.style.top).toBe('-6px');
    expect(target.style.bottom).toBe('-6px');

    act(() => target.click());

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('groups the options of a RadioGroup under its title', async () => {
    const selectValue = jest.fn();

    await show(
      <RadioGroup
        data={['monthly', 'yearly']}
        labels={['Monthly', 'Yearly']}
        selectValue={selectValue}
        selectedValue="monthly"
        title="Plan"
      />,
    );

    const group = find('[role="radiogroup"]');
    const radios = group.querySelectorAll<HTMLElement>('[role="radio"]');

    expect(group.getAttribute('aria-label')).toBe('Plan');
    expect(radios).toHaveLength(2);
    expect(radios[0].getAttribute('aria-checked')).toBe('true');
    expect(radios[1].getAttribute('aria-label')).toBe('Yearly');

    keyDown(radios[1], ' ');

    expect(selectValue).toHaveBeenCalledWith('yearly');
  });
});
