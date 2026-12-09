import React, {type ReactElement} from 'react';
import {I18nManager, Platform, StyleSheet, Text} from 'react-native';
import {act, fireEvent, render, screen} from '@testing-library/react-native';

import {createComponent} from '../../../../test/testUtils';
import {light} from '../../../utils/colors';
import {Tooltip, type TooltipProps} from './Tooltip';
import {tooltipOffset} from './utils';

// The methods React Native's Jest setup puts on host components.

const mockNativeMethodsModule = require('@react-native/jest-preset/jest/MockNativeMethods');
const MockNativeMethods: Record<'measureInWindow', jest.Mock> =
  mockNativeMethodsModule.default ?? mockNativeMethodsModule;

const Component = (props?: Partial<TooltipProps>): ReactElement =>
  createComponent(
    <Tooltip text="Copy link" {...props}>
      <Text>icon</Text>
    </Tooltip>,
  );

const anchor = (): ReturnType<typeof screen.getByTestId> =>
  screen.getByTestId('tooltip-anchor');

// The bubble is hidden from assistive technology on native.
const bubble = (): ReturnType<typeof screen.queryByTestId> =>
  screen.queryByTestId('tooltip', {includeHiddenElements: true});

const boxStyle = (): Record<string, unknown> =>
  StyleSheet.flatten(
    screen.getByTestId('tooltip-box', {includeHiddenElements: true}).props
      .style,
  );

const advance = (ms: number): void => {
  act(() => {
    jest.advanceTimersByTime(ms);
  });
};

describe('[Tooltip]', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    MockNativeMethods.measureInWindow.mockImplementation(
      (callback: (...rect: number[]) => void) => callback(150, 300, 40, 40),
    );
  });

  afterEach(() => {
    MockNativeMethods.measureInWindow.mockReset();
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  describe('tooltipOffset', () => {
    it('centers the tooltip on its anchor', () => {
      expect(tooltipOffset(110, 40, 390)).toBe(-100);
      expect(tooltipOffset(110, 40, 390, 120)).toBe(-100);
    });

    it('keeps a small bubble centered near the edge when it still fits', () => {
      // A 120 wide bubble centered on an anchor at 60..100 spans 20..140.
      expect(tooltipOffset(60, 40, 390, 120)).toBe(-100);
    });

    it('moves the bubble right at the left edge of the window', () => {
      // Centered, a 120 wide bubble would span -30..90; it starts at 8.
      const bubbleLeft = 10 + tooltipOffset(10, 40, 390, 120) + 60;

      expect(bubbleLeft).toBe(8);
    });

    it('moves the bubble left at the right edge of the window', () => {
      // It ends 8 points before the 390 wide window.
      const bubbleLeft = 340 + tooltipOffset(340, 40, 390, 120) + 60;

      expect(bubbleLeft + 120).toBe(382);
    });

    it('keeps to the left margin in a window narrower than the bubble', () => {
      expect(60 + tooltipOffset(60, 40, 200)).toBe(8);
    });
  });

  describe('touch', () => {
    it('is hidden at first and after a short press', () => {
      render(Component());
      expect(bubble()).toBeNull();

      fireEvent(anchor(), 'touchStart');
      advance(200);
      fireEvent(anchor(), 'touchEnd');
      advance(2000);

      expect(bubble()).toBeNull();
    });

    it('appears when a touch is held', () => {
      render(Component());

      fireEvent(anchor(), 'touchStart');
      advance(500);

      expect(bubble()).toHaveTextContent('Copy link');
    });

    it('stays for a moment after the touch ends, then hides', () => {
      render(Component());
      fireEvent(anchor(), 'touchStart');
      advance(500);

      fireEvent(anchor(), 'touchEnd');
      advance(1000);
      expect(bubble()).not.toBeNull();

      advance(600);
      expect(bubble()).toBeNull();
    });

    it('hides when the touch is cancelled, for example by scrolling', () => {
      render(Component());
      fireEvent(anchor(), 'touchStart');
      advance(500);

      fireEvent(anchor(), 'touchCancel');

      expect(bubble()).toBeNull();
    });

    it('does not appear after it unmounts', () => {
      render(Component());
      fireEvent(anchor(), 'touchStart');

      screen.unmount();

      expect(() => advance(1000)).not.toThrow();
    });
  });

  describe('pointer and keyboard on the web', () => {
    beforeEach(() => {
      jest.replaceProperty(Platform, 'OS', 'web');
    });

    it('appears after the pointer rests on the element', () => {
      render(Component());

      anchor().props.onPointerEnter();
      advance(299);
      expect(bubble()).toBeNull();

      advance(1);
      expect(bubble()).not.toBeNull();
    });

    it('does not appear when the pointer only passes over', () => {
      render(Component());

      anchor().props.onPointerEnter();
      advance(100);
      act(() => {
        anchor().props.onPointerLeave();
      });
      advance(1000);

      expect(bubble()).toBeNull();
    });

    it('hides when the pointer leaves', () => {
      render(Component());
      anchor().props.onPointerEnter();
      advance(300);

      act(() => {
        anchor().props.onPointerLeave();
      });

      expect(bubble()).toBeNull();
    });

    it('shows on a long touch, not on a touch passing over', () => {
      render(Component());
      const touch = {nativeEvent: {pointerType: 'touch'}};

      anchor().props.onPointerEnter(touch);
      advance(1000);
      expect(bubble()).toBeNull();

      anchor().props.onPointerDown(touch);
      advance(499);
      expect(bubble()).toBeNull();

      advance(1);
      expect(bubble()).not.toBeNull();

      // The finger leaving does not hide it; it stays for touchDuration.
      act(() => {
        anchor().props.onPointerLeave(touch);
        anchor().props.onPointerUp(touch);
      });
      advance(1499);
      expect(bubble()).not.toBeNull();

      advance(1);
      expect(bubble()).toBeNull();
    });

    it('does not show for a short touch', () => {
      render(Component());
      const touch = {nativeEvent: {pointerType: 'touch'}};

      anchor().props.onPointerDown(touch);
      advance(200);
      act(() => {
        anchor().props.onPointerUp(touch);
      });
      advance(1000);

      expect(bubble()).toBeNull();
    });

    it('hides when the browser takes the touch over', () => {
      render(Component());
      const touch = {nativeEvent: {pointerType: 'touch'}};

      anchor().props.onPointerDown(touch);
      advance(500);
      expect(bubble()).not.toBeNull();

      act(() => {
        anchor().props.onPointerCancel(touch);
      });
      expect(bubble()).toBeNull();
    });

    it('leaves a mouse press to the pointer', () => {
      render(Component());
      const mouse = {nativeEvent: {pointerType: 'mouse'}};

      anchor().props.onPointerDown(mouse);
      anchor().props.onPointerUp(mouse);
      anchor().props.onPointerCancel(mouse);
      advance(1000);

      expect(bubble()).toBeNull();
    });

    it('appears at once on keyboard focus and hides on blur', () => {
      render(Component());

      act(() => {
        anchor().props.onFocus();
      });
      expect(bubble()).not.toBeNull();

      act(() => {
        anchor().props.onBlur();
      });
      expect(bubble()).toBeNull();
    });

    it('hides on Escape', () => {
      render(Component());
      act(() => {
        anchor().props.onFocus();
      });

      act(() => {
        anchor().props.onKeyDown({key: 'Escape'});
      });

      expect(bubble()).toBeNull();
    });

    // Tooltip.web.test.tsx checks, in a DOM, which element points at it.
    it('gives the bubble an id to be described by, and the tooltip role', () => {
      render(Component());

      act(() => {
        anchor().props.onFocus();
      });

      expect(bubble()?.props.nativeID).toBeTruthy();
      expect(bubble()?.props.role).toBe('tooltip');
      // The wrapper is not what a screen reader focuses.
      expect(anchor().props['aria-describedby']).toBeUndefined();
    });
  });

  describe('appearance', () => {
    const open = (props?: Partial<TooltipProps>): void => {
      render(Component(props));
      fireEvent(anchor(), 'layout', {
        nativeEvent: {layout: {width: 40, height: 40, x: 0, y: 0}},
      });
      fireEvent(anchor(), 'touchStart');
      advance(500);
    };

    it('inverts the page colors', () => {
      open();

      expect(StyleSheet.flatten(bubble()?.props.style).backgroundColor).toBe(
        light.text.basic,
      );
      expect(
        StyleSheet.flatten(
          screen.getByText('Copy link', {includeHiddenElements: true}).props
            .style,
        ).color,
      ).toBe(light.bg.basic);
    });

    it('sits above its anchor by default, centered on it', () => {
      open();

      // The anchor's measured height, not a percentage.
      expect(boxStyle()).toMatchObject({bottom: 40, left: -100});
    });

    it('re-centers once it knows how wide the bubble is', () => {
      MockNativeMethods.measureInWindow.mockImplementation(
        (callback: (...rect: number[]) => void) => callback(20, 300, 40, 40),
      );
      open();
      // Assuming the widest bubble, the box is pushed in from the edge.
      expect(boxStyle().left).toBe(-12);

      fireEvent(
        screen.getByTestId('tooltip', {includeHiddenElements: true}),
        'layout',
        {nativeEvent: {layout: {width: 60, height: 28, x: 0, y: 0}}},
      );

      // A 60 wide bubble fits centered on the anchor.
      expect(boxStyle().left).toBe(-100);
    });

    it('keeps its measured offset in right-to-left layouts', () => {
      jest.replaceProperty(I18nManager, 'isRTL', true);
      open();

      expect(boxStyle().end).toBe(-100);
      expect(boxStyle().left).toBeUndefined();
    });

    it('can sit below', () => {
      open({placement: 'bottom'});

      expect(boxStyle().top).toBe(40);
    });

    it('raises its anchor above neighbours only while visible', () => {
      render(Component());
      expect(StyleSheet.flatten(anchor().props.style).zIndex).toBeUndefined();

      fireEvent(anchor(), 'touchStart');
      advance(500);

      expect(StyleSheet.flatten(anchor().props.style).zIndex).toBe(1);
    });

    it('is hidden from assistive technology on native', () => {
      open();

      expect(screen.queryByTestId('tooltip')).toBeNull();
      expect(bubble()?.props.importantForAccessibility).toBe(
        'no-hide-descendants',
      );
    });
  });
});
