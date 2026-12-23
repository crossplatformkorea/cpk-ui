import React, {type ReactElement} from 'react';
import {Platform, StyleSheet} from 'react-native';
import {fireEvent, render, screen} from '@testing-library/react-native';

import {createComponent} from '../../../../test/testUtils';
import {light} from '../../../utils/colors';
import {Slider, type SliderProps} from './Slider';
import {sliderValueAt, snapSliderValue} from './utils';

const Component = (props?: Partial<SliderProps>): ReactElement =>
  createComponent(<Slider value={0} {...props} />);

const slider = (): ReturnType<typeof screen.getByTestId> =>
  screen.getByTestId('slider');

const flat = (testID: string): Record<string, unknown> =>
  StyleSheet.flatten(screen.getByTestId(testID).props.style);

// The track is 224 wide and the thumb 24, so the thumb travels 200 points and
// a position of 12 + 2 * percent is that percent of the range.
const WIDTH = 224;

const layout = (): void => {
  fireEvent(slider(), 'layout', {
    nativeEvent: {layout: {width: WIDTH, height: 44, x: 0, y: 0}},
  });
};

// What PanResponder reads from a responder event for one finger at pageX.
const touch = (
  startPageX: number,
  pageX: number,
  locationX = pageX,
): Record<string, unknown> => ({
  nativeEvent: {locationX, pageX, touches: [{pageX}]},
  touchHistory: {
    indexOfSingleActiveTouch: 0,
    mostRecentTimeStamp: pageX + 1,
    numberActiveTouches: 1,
    touchBank: [
      {
        touchActive: true,
        startPageX,
        startPageY: 0,
        startTimeStamp: 0,
        currentPageX: pageX,
        currentPageY: 0,
        currentTimeStamp: pageX + 1,
        previousPageX: startPageX,
        previousPageY: 0,
        previousTimeStamp: 0,
      },
    ],
  },
});

const dragFromTo = (from: number, to: number): void => {
  const {props} = slider();

  props.onResponderGrant(touch(from, from));
  props.onResponderMove(touch(from, to, from));
  props.onResponderRelease(touch(from, to, from));
};

describe('[Slider]', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('snapSliderValue', () => {
    it.each([
      [0.5, 0, 1, 0, 0.5],
      [1.4, 0, 1, 0, 1],
      [-3, 0, 1, 0, 0],
      [NaN, 2, 8, 0, 2],
      [0.34, 0, 1, 0.1, 0.3],
      [0.36, 0, 1, 0.1, 0.4],
      [0.1 + 0.2, 0, 1, 0.1, 0.3],
      [7, 0, 10, 5, 5],
      [8, 0, 10, 5, 10],
      [14, 10, 20, 3, 13],
      [20, 10, 20, 3, 19],
    ])('%p in %p..%p by %p is %p', (value, min, max, step, expected) => {
      expect(snapSliderValue(value, min, max, step)).toBe(expected);
    });
  });

  describe('sliderValueAt', () => {
    it.each([
      [12, 0],
      [112, 50],
      [212, 100],
      [0, 0],
      [400, 100],
      [61, 25],
    ])('position %i is %i of 0..100', (x, expected) => {
      expect(sliderValueAt(x, WIDTH, 0, 100, 1, false)).toBe(expected);
    });

    it('runs from the other edge in right-to-left layouts', () => {
      expect(sliderValueAt(12, WIDTH, 0, 100, 1, true)).toBe(100);
      expect(sliderValueAt(62, WIDTH, 0, 100, 1, true)).toBe(75);
    });

    it('is the minimum before the track has a width', () => {
      expect(sliderValueAt(50, 0, 10, 20, 0, false)).toBe(10);
    });
  });

  describe('appearance', () => {
    it('places the thumb and the fill at the value', () => {
      render(Component({value: 0.25}));
      layout();

      expect(flat('slider-thumb').start).toBe(50);
      expect(flat('slider-fill').width).toBe(62);
    });

    it('uses the color for the fill and the thumb border', () => {
      render(Component({value: 0.5, color: 'info'}));

      expect(flat('slider-fill').backgroundColor).toBe(light.button.info.bg);
      expect(flat('slider-thumb').borderColor).toBe(light.button.info.bg);
    });

    it('draws a pale color in its page shade, so the track can be told from the rest', () => {
      render(Component({value: 0.5, color: 'success'}));

      expect(flat('slider-fill').backgroundColor).toBe(light.role.success);
      expect(flat('slider-thumb').borderColor).toBe(light.role.success);
    });

    it('greys out when disabled', () => {
      render(Component({value: 0.5, disabled: true}));

      expect(flat('slider-fill').backgroundColor).toBe(light.bg.disabled);
    });

    it('is a 44 point tall touch target', () => {
      render(Component());

      expect(StyleSheet.flatten(slider().props.style).height).toBe(44);
    });
  });

  describe('dragging', () => {
    it('jumps to the pressed position', () => {
      const onValueChange = jest.fn();

      render(Component({onValueChange, maximumValue: 100, step: 1, value: 0}));
      layout();
      slider().props.onResponderGrant(touch(112, 112));

      expect(onValueChange).toHaveBeenLastCalledWith(50);
    });

    it('follows the finger and reports the final value once', () => {
      const onValueChange = jest.fn();
      const onSlidingComplete = jest.fn();

      render(
        Component({
          onValueChange,
          onSlidingComplete,
          maximumValue: 100,
          step: 1,
          value: 0,
        }),
      );
      layout();
      dragFromTo(12, 162);

      expect(onValueChange).toHaveBeenLastCalledWith(75);
      expect(onSlidingComplete).toHaveBeenCalledTimes(1);
      expect(onSlidingComplete).toHaveBeenCalledWith(75);
    });

    it('does not report a value that did not change', () => {
      const onValueChange = jest.fn();

      render(
        Component({onValueChange, maximumValue: 100, step: 50, value: 50}),
      );
      layout();
      dragFromTo(112, 120);

      expect(onValueChange).not.toHaveBeenCalled();
    });

    it('does not respond while disabled', () => {
      render(Component({disabled: true}));

      expect(slider().props.onStartShouldSetResponder(touch(0, 0))).toBe(false);
    });

    it('keeps a horizontal drag from a parent scroll view', () => {
      render(Component());

      expect(slider().props.onResponderTerminationRequest(touch(0, 0))).toBe(
        false,
      );
    });
  });

  describe('assistive actions', () => {
    const act = (actionName: string): void => {
      fireEvent(slider(), 'accessibilityAction', {nativeEvent: {actionName}});
    };

    it('steps by the step', () => {
      const onValueChange = jest.fn();
      const onSlidingComplete = jest.fn();

      render(
        Component({
          onValueChange,
          onSlidingComplete,
          maximumValue: 10,
          step: 2,
          value: 4,
        }),
      );

      act('increment');
      expect(onValueChange).toHaveBeenLastCalledWith(6);
      expect(onSlidingComplete).toHaveBeenLastCalledWith(6);

      act('decrement');
      expect(onValueChange).toHaveBeenLastCalledWith(2);
    });

    it('steps by a tenth of the range without a step', () => {
      const onValueChange = jest.fn();

      render(Component({onValueChange, maximumValue: 50, value: 20}));
      act('increment');

      expect(onValueChange).toHaveBeenLastCalledWith(25);
    });

    it('stops at the ends', () => {
      const onValueChange = jest.fn();

      render(Component({onValueChange, maximumValue: 10, step: 1, value: 10}));
      act('increment');

      expect(onValueChange).not.toHaveBeenCalled();
    });
  });

  describe('keyboard on the web', () => {
    const press = (key: string): jest.Mock => {
      const preventDefault = jest.fn();

      slider().props.onKeyDown({key, preventDefault});

      return preventDefault;
    };

    beforeEach(() => {
      jest.replaceProperty(Platform, 'OS', 'web');
    });

    it.each([
      ['ArrowRight', 51],
      ['ArrowUp', 51],
      ['ArrowLeft', 49],
      ['ArrowDown', 49],
      ['PageUp', 55],
      ['PageDown', 45],
      ['Home', 0],
      ['End', 100],
    ])('%s moves to %i', (key, expected) => {
      const onValueChange = jest.fn();

      render(Component({onValueChange, maximumValue: 100, step: 1, value: 50}));

      expect(press(key)).toHaveBeenCalled();
      expect(onValueChange).toHaveBeenLastCalledWith(expected);
    });

    it('follows the direction the browser lays the slider out in', () => {
      (globalThis as {getComputedStyle?: unknown}).getComputedStyle = () => ({
        direction: 'rtl',
      });
      const onValueChange = jest.fn();

      render(Component({onValueChange, maximumValue: 100, step: 1, value: 50}));
      fireEvent(slider(), 'layout', {
        nativeEvent: {
          layout: {width: WIDTH, height: 44, x: 0, y: 0},
          target: {},
        },
      });

      // The arrows swap, the left edge is the maximum, and the thumb is
      // placed from the right: one direction for all three.
      press('ArrowLeft');
      expect(onValueChange).toHaveBeenLastCalledWith(51);

      slider().props.onResponderGrant(touch(12, 12));
      expect(onValueChange).toHaveBeenLastCalledWith(100);

      expect(flat('slider-thumb')).toMatchObject({right: 100});
      expect(flat('slider-thumb').left).toBeUndefined();

      delete (globalThis as {getComputedStyle?: unknown}).getComputedStyle;
    });

    it('leaves other keys alone', () => {
      render(Component());

      expect(press('Tab')).not.toHaveBeenCalled();
    });
  });

  describe('accessibility', () => {
    it('is an adjustable control with its position and value', () => {
      render(
        Component({
          accessibilityLabel: 'Volume',
          formatValue: (value) => `${value} percent`,
          maximumValue: 200,
          step: 1,
          value: 50,
        }),
      );

      const element = screen.getByRole('adjustable', {name: 'Volume'});

      expect(element.props.accessibilityValue).toEqual({
        min: 0,
        max: 100,
        now: 25,
        text: '50 percent',
      });
      expect(element.props.accessibilityActions).toEqual([
        {name: 'increment'},
        {name: 'decrement'},
      ]);
      expect(element.props.tabIndex).toBe(0);
    });

    it('reads a value without floating point noise', () => {
      render(Component({maximumValue: 1, value: 0.1 + 0.2}));

      expect(slider().props.accessibilityValue.text).toBe('0.3');
      expect(slider().props['aria-valuetext']).toBe('0.3');
    });

    it('reads a large whole value as it is', () => {
      render(
        Component({
          maximumValue: 1000000000010,
          minimumValue: 1000000000001,
          step: 1,
          value: 1000000000002,
        }),
      );

      expect(slider().props.accessibilityValue.text).toBe('1000000000002');
    });

    it('reports the disabled state and leaves the tab order', () => {
      render(Component({disabled: true}));

      expect(slider().props.accessibilityState).toEqual({disabled: true});
      expect(slider().props.tabIndex).toBe(-1);
    });
  });
});
