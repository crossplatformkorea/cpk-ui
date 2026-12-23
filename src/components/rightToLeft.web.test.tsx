/**
 * @jest-environment jsdom
 */
// This file runs in jsdom; the project `lib` has no DOM types.
/// <reference lib="dom" />
/// <reference lib="dom.iterable" />
import React, {act} from 'react';
import {createRoot, type Root} from 'react-dom/client';

// Render through react-native-web, as a web build does. It does not swap left
// and right in a right-to-left document, as iOS and Android do.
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
jest.mock('expo-haptics', () => ({impactAsync: jest.fn()}));
jest.mock('expo-font', () => ({
  isLoaded: jest.fn().mockReturnValue(true),
  loadAsync: jest.fn().mockResolvedValue(true),
}));

import {View} from 'react-native';
import {AlertDialog} from './modals/AlertDialog/AlertDialog';
import {Accordion} from './uis/Accordion/Accordion';
import {Badge} from './uis/Badge/Badge';
import {Chip} from './uis/Chip/Chip';
import {EditText} from './uis/EditText/EditText';
import {TimePicker} from './uis/TimePicker/TimePicker';
import {ThemeProvider} from '../providers/ThemeProvider';

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean | undefined;
}

type Side = 'Left' | 'Right';

describe.each([
  ['ltr', 'Left', 'Right'],
  ['rtl', 'Right', 'Left'],
] as const)('spacing in a document that runs %s', (dir, start, end) => {
  let container: HTMLDivElement;
  let root: Root;

  beforeAll(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  });

  beforeEach(() => {
    document.documentElement.dir = dir;
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    document.documentElement.dir = '';
  });

  const show = async (element: React.ReactElement): Promise<void> => {
    await act(async () => {
      root.render(<ThemeProvider>{element}</ThemeProvider>);
    });
  };

  const styleOf = (testID: string): CSSStyleDeclaration => {
    const element = document.querySelector(`[data-testid="${testID}"]`);

    if (!element) throw new Error(`Nothing has the testID ${testID}`);

    return getComputedStyle(element);
  };

  const margin = (style: CSSStyleDeclaration, side: Side): string =>
    style[`margin${side}`] || '0px';

  const padding = (style: CSSStyleDeclaration, side: Side): string =>
    style[`padding${side}`] || '0px';

  it('keeps the gap between the actions of an AlertDialog', async () => {
    await show(
      <AlertDialog
        actions={[
          <View key="cancel" testID="cancel" />,
          <View key="delete" testID="delete" />,
        ]}
        title="Delete the draft?"
        visible
      />,
    );

    expect(margin(styleOf('delete'), start)).toBe('12px');
    expect(margin(styleOf('delete'), end)).toBe('0px');
    expect(margin(styleOf('cancel'), start)).toBe('0px');
    expect(margin(styleOf('cancel'), end)).toBe('0px');
  });

  it('keeps an Accordion toggle in front of the title apart from it', async () => {
    await show(
      <Accordion
        data={[{title: 'Section', items: []}]}
        styles={{toggleElement: {opacity: 0.99}}}
        toggleElement={<View testID="toggle" />}
        toggleElementPosition="left"
      />,
    );
    const toggle = document.querySelector('[data-testid="toggle"]');
    const style = getComputedStyle(toggle!.parentElement!);

    expect(margin(style, end)).toBe('12px');
    expect(margin(style, start)).toBe('0px');
  });

  it('pads a Chip evenly around its text and its remove button', async () => {
    await show(<Chip onClose={() => {}} onPress={() => {}} text="expo" />);

    expect(padding(styleOf('chip-press'), start)).toBe('12px');
    expect(padding(styleOf('chip-press'), end)).toBe('4px');
    expect(padding(styleOf('chip-close'), start)).toBe('2px');
    expect(padding(styleOf('chip-close'), end)).toBe('10px');
  });

  it('spaces the elements beside the text of an EditText', async () => {
    await show(
      <EditText
        endElement={<View testID="after" />}
        startElement={<View testID="before" />}
      />,
    );

    expect(margin(styleOf('before'), start)).toBe('-4px');
    expect(margin(styleOf('before'), end)).toBe('4px');
    expect(margin(styleOf('after'), start)).toBe('4px');
    expect(margin(styleOf('after'), end)).toBe('-4px');
  });

  it('pins a Badge to the corner where a line ends', async () => {
    await show(
      <Badge testID="count" text={3}>
        <View />
      </Badge>,
    );
    const badge = document.querySelector('[data-testid="count"]')!;
    const side = end === 'Left' ? 'left' : 'right';
    const other = end === 'Left' ? 'right' : 'left';

    for (const element of [badge, badge.parentElement!]) {
      expect(getComputedStyle(element)[side]).toMatch(/^(0px|-4px)$/);
      expect(getComputedStyle(element)[other]).toMatch(/^(auto|)$/);
    }
  });

  it('lets a style replace the corner of a Badge and the padding in a Chip', async () => {
    await show(
      <>
        <Badge styles={{badge: {end: 0}}} testID="inside" text={3}>
          <View />
        </Badge>
        <Badge
          styles={{badge: {end: 'auto', start: -4}}}
          testID="across"
          text={3}
        >
          <View />
        </Badge>
        <Chip
          onClose={() => {}}
          styles={{close: {paddingEnd: 3, paddingStart: 9}}}
          text="expo"
        />
      </>,
    );
    const at = (name: string, side: Side): string =>
      styleOf(name)[side === 'Left' ? 'left' : 'right'];

    expect(at('inside', end)).toBe('0px');
    expect(at('across', start)).toBe('-4px');
    expect(at('across', end)).toBe('auto');
    expect(padding(styleOf('chip-close'), start)).toBe('9px');
    expect(padding(styleOf('chip-close'), end)).toBe('3px');
  });

  it('keeps the margin a style gives an action and an Accordion toggle', async () => {
    await show(
      <>
        <AlertDialog
          actions={[
            <View key="only" style={{marginHorizontal: 6}} testID="only" />,
          ]}
          title="Delete the draft?"
          visible
        />
        <Accordion
          data={[{title: 'Section', items: []}]}
          styles={{toggleElement: {marginHorizontal: 8}}}
          toggleElement={<View testID="toggle" />}
        />
      </>,
    );
    const toggle = document.querySelector('[data-testid="toggle"]');

    expect(margin(styleOf('only'), end)).toBe('6px');
    expect(margin(getComputedStyle(toggle!.parentElement!), start)).toBe('8px');
  });

  // Arabic and Hebrew write a time from left to right too: 8:30.
  it('puts the hour of a TimePicker to the left of the minute', async () => {
    await show(
      <TimePicker locale="en-US" value={new Date(2026, 0, 1, 8, 30)} />,
    );
    const hour = document.querySelector('[data-testid="time-picker-hour"]')!;

    expect(getComputedStyle(hour.parentElement!).direction).toBe('ltr');
  });
});
