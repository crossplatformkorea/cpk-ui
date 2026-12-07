import React, {type ReactElement} from 'react';
import {AccessibilityInfo, Animated, StyleSheet} from 'react-native';
import {act, fireEvent, render, screen} from '@testing-library/react-native';

import {createComponent} from '../../../../test/testUtils';
import {light} from '../../../utils/colors';
import {ProgressBar, type ProgressBarProps} from './ProgressBar';
import {clampProgress} from './utils';

const Component = (props?: ProgressBarProps): ReactElement =>
  createComponent(<ProgressBar {...props} />);

const trackStyle = (): Record<string, unknown> =>
  StyleSheet.flatten(screen.getByTestId('progress-bar').props.style);

const fillStyle = (): Record<string, unknown> =>
  StyleSheet.flatten(screen.getByTestId('progress-bar-fill').props.style);

const layout = (width: number): void => {
  fireEvent(screen.getByTestId('progress-bar'), 'layout', {
    nativeEvent: {layout: {width, height: 4, x: 0, y: 0}},
  });
};

describe('[ProgressBar]', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest
      .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
      .mockResolvedValue(false);
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  describe('clampProgress', () => {
    it.each([
      [0, 0],
      [0.25, 0.25],
      [1, 1],
      [1.5, 1],
      [-0.2, 0],
      [NaN, 0],
      [Infinity, 0],
    ])('%p becomes %p', (value, expected) => {
      expect(clampProgress(value)).toBe(expected);
    });
  });

  describe('determinate', () => {
    it('fills the given fraction of the track', () => {
      render(Component({value: 0.25}));

      expect(fillStyle().width).toBe('25%');
    });

    it('animates to a new value', () => {
      render(Component({value: 0.25}));

      screen.rerender(Component({value: 0.75}));
      act(() => {
        jest.advanceTimersByTime(1000);
      });

      expect(fillStyle().width).toBe('75%');
    });

    it('never fills past the track', () => {
      render(Component({value: 3}));

      expect(fillStyle().width).toBe('100%');
    });

    it('jumps to the value when the system asks to reduce motion', async () => {
      jest
        .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
        .mockResolvedValue(true);
      const timing = jest.spyOn(Animated, 'timing');

      render(Component({value: 0.25}));
      await act(async () => {});
      timing.mockClear();

      screen.rerender(Component({value: 0.75}));

      expect(timing).not.toHaveBeenCalled();
      expect(fillStyle().width).toBe('75%');
    });
  });

  describe('indeterminate', () => {
    it('sweeps a segment across the track once it knows its width', () => {
      const loop = jest.spyOn(Animated, 'loop');

      render(Component());
      expect(loop).not.toHaveBeenCalled();

      layout(200);

      expect(loop).toHaveBeenCalledTimes(1);
      expect(fillStyle().width).toBe('40%');
    });

    it('stays still when the system asks to reduce motion', async () => {
      jest
        .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
        .mockResolvedValue(true);
      const loop = jest.spyOn(Animated, 'loop');

      render(Component());
      await act(async () => {});
      loop.mockClear();
      layout(200);

      expect(loop).not.toHaveBeenCalled();
      expect(fillStyle()).toMatchObject({width: '100%', opacity: 0.5});
    });

    it('stops sweeping when a value arrives', () => {
      const stop = jest.fn();
      jest
        .spyOn(Animated, 'loop')
        .mockReturnValue({start: jest.fn(), stop, reset: jest.fn()});

      render(Component());
      layout(200);
      screen.rerender(Component({value: 0.5}));

      expect(stop).toHaveBeenCalledTimes(1);
    });
  });

  describe('appearance', () => {
    it.each([
      'primary',
      'secondary',
      'success',
      'danger',
      'warning',
      'info',
    ] as const)('fills with %s', (color) => {
      render(Component({value: 0.5, color}));

      // The fill itself, except the two that are too pale next to the track.
      expect(fillStyle().backgroundColor).toBe(
        color === 'success' || color === 'warning'
          ? light.role[color]
          : light.button[color].bg,
      );
    });

    it('rounds the track to its height', () => {
      render(Component({value: 0.5, height: 8}));

      expect(trackStyle()).toMatchObject({
        height: 8,
        borderRadius: 4,
        backgroundColor: light.role.underlay,
      });
    });

    it('lets styles override the track and the fill', () => {
      render(
        Component({
          value: 0.5,
          styles: {
            track: {backgroundColor: 'lightgray'},
            fill: {backgroundColor: 'rebeccapurple'},
          },
        }),
      );

      expect(trackStyle().backgroundColor).toBe('lightgray');
      expect(fillStyle().backgroundColor).toBe('rebeccapurple');
    });
  });

  describe('accessibility', () => {
    it('reports the percentage', () => {
      render(Component({value: 0.256, accessibilityLabel: 'Uploading photo'}));

      const bar = screen.getByRole('progressbar', {name: 'Uploading photo'});

      expect(bar.props.accessibilityValue).toEqual({min: 0, max: 100, now: 26});
      expect(bar.props.accessibilityState).toEqual({busy: false});
    });

    it('carries the same state as aria props, which the web reads', () => {
      render(Component({value: 0.256}));

      expect(screen.getByTestId('progress-bar').props).toMatchObject({
        'aria-valuemin': 0,
        'aria-valuemax': 100,
        'aria-valuenow': 26,
        'aria-busy': false,
      });

      screen.rerender(Component());

      const {props} = screen.getByTestId('progress-bar');

      expect(props['aria-busy']).toBe(true);
      expect(props['aria-valuenow']).toBeUndefined();
    });

    it('reports busy, with no value, while the amount is unknown', () => {
      render(Component({accessibilityLabel: 'Syncing'}));

      const bar = screen.getByRole('progressbar', {name: 'Syncing'});

      expect(bar.props.accessibilityValue).toBeUndefined();
      expect(bar.props.accessibilityState).toEqual({busy: true});
    });
  });
});
