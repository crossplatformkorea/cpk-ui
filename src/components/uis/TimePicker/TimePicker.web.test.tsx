/**
 * @jest-environment jsdom
 */
// This file runs in jsdom; the project `lib` has no DOM types.
/// <reference lib="dom" />
/// <reference lib="dom.iterable" />
import React, {act, useState} from 'react';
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

import {ThemeProvider} from '../../../providers/ThemeProvider';
import {TimePicker} from './TimePicker';

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean | undefined;
}

const EVENING = new Date(2026, 10, 2, 21, 5);

function Controlled({
  disabled,
  onChange,
}: {
  disabled?: boolean;
  onChange?: (date: Date) => void;
}): React.JSX.Element {
  const [value, setValue] = useState(EVENING);

  return (
    <TimePicker
      disabled={disabled}
      locale="en-US"
      onChange={(next) => {
        setValue(next);
        onChange?.(next);
      }}
      value={value}
    />
  );
}

describe('[TimePicker] day period on the web', () => {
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

  const show = async (element: React.ReactElement): Promise<void> => {
    await act(async () => {
      root.render(<ThemeProvider>{element}</ThemeProvider>);
    });
  };

  const option = (period: 'am' | 'pm'): HTMLElement => {
    const element = container.querySelector<HTMLElement>(
      `[data-testid="time-picker-${period}"]`,
    );

    if (!element) throw new Error(`No ${period} option`);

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

  it('is a radio group with one tab stop, on the chosen option', async () => {
    await show(<Controlled />);

    expect(container.querySelector('[role="radiogroup"]')).not.toBeNull();
    expect(option('pm').getAttribute('role')).toBe('radio');
    expect(option('pm').getAttribute('aria-checked')).toBe('true');
    expect(option('pm').tabIndex).toBe(0);
    expect(option('am').getAttribute('aria-checked')).toBe('false');
    expect(option('am').tabIndex).toBe(-1);
  });

  it('moves focus to the other option and chooses it with an arrow key', async () => {
    const onChange = jest.fn();

    await show(<Controlled onChange={onChange} />);
    act(() => option('pm').focus());

    const event = keyDown(option('pm'), 'ArrowRight');

    expect(event.defaultPrevented).toBe(true);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0][0].getHours()).toBe(9);
    expect(document.activeElement).toBe(option('am'));
    expect(option('am').tabIndex).toBe(0);
    expect(option('pm').tabIndex).toBe(-1);

    keyDown(option('am'), 'ArrowUp');

    expect(onChange.mock.calls[1][0].getHours()).toBe(21);
    expect(document.activeElement).toBe(option('pm'));
  });

  it('chooses the focused option once on Space and keeps the page from scrolling', async () => {
    const onChange = jest.fn();

    await show(<Controlled onChange={onChange} />);

    const event = keyDown(option('am'), ' ');

    expect(event.defaultPrevented).toBe(true);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(option('am').getAttribute('aria-checked')).toBe('true');
  });

  it('leaves other keys to the browser', async () => {
    const onChange = jest.fn();

    await show(<Controlled onChange={onChange} />);

    expect(keyDown(option('pm'), 'Tab').defaultPrevented).toBe(false);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('takes no key and no tab stop while disabled', async () => {
    const onChange = jest.fn();

    await show(<Controlled disabled onChange={onChange} />);
    keyDown(option('am'), 'ArrowRight');
    keyDown(option('am'), ' ');

    expect(onChange).not.toHaveBeenCalled();
    expect(option('am').tabIndex).toBe(-1);
    expect(option('pm').tabIndex).toBe(-1);
    expect(option('pm').getAttribute('aria-disabled')).toBe('true');
  });
});
