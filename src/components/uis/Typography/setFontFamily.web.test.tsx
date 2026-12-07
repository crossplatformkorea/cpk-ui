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

import {Text, TextInput} from 'react-native';
import {setFontFamily} from './Typography';

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean | undefined;
}

describe('[setFontFamily] web', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeAll(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    setFontFamily({body: {normal: 'Body', bold: 'Body-Bold'}});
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

  it('keeps the style of nested Text, which renders a bare DOM element', () => {
    act(() => {
      root.render(
        <Text>
          outer <Text style={{color: 'rgb(255, 0, 0)'}}>inner</Text>
        </Text>,
      );
    });

    const inner = [...container.querySelectorAll('span')].find(
      (node) => node.textContent === 'inner',
    );

    expect(inner?.style.color).toBe('rgb(255, 0, 0)');
  });

  it('still renders top-level Text and TextInput', () => {
    act(() => {
      root.render(
        <>
          <Text style={{color: 'rgb(0, 0, 255)'}}>top</Text>
          <TextInput defaultValue="typed" />
        </>,
      );
    });

    expect(container.textContent).toContain('top');
    expect(container.querySelector('input')?.value).toBe('typed');
  });
});
