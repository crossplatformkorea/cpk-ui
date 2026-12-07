import React, {type ReactElement} from 'react';
import {AccessibilityInfo, Animated, StyleSheet} from 'react-native';
import {act, render, screen} from '@testing-library/react-native';

import {createComponent} from '../../../../test/testUtils';
import {light} from '../../../utils/colors';
import {Skeleton, type SkeletonProps} from './Skeleton';

const Component = (props?: SkeletonProps): ReactElement =>
  createComponent(<Skeleton {...props} />);

// The skeleton is hidden from assistive technology, so queries must opt in.
const getSkeleton = (): ReturnType<typeof screen.getByTestId> =>
  screen.getByTestId('skeleton', {includeHiddenElements: true});

const skeletonStyle = (): Record<string, unknown> =>
  StyleSheet.flatten(getSkeleton().props.style);

describe('[Skeleton]', () => {
  let loop: jest.SpyInstance;

  beforeEach(() => {
    loop = jest.spyOn(Animated, 'loop');
    jest
      .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
      .mockResolvedValue(false);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('shape', () => {
    it('is a full-width rounded line by default', () => {
      render(Component());

      expect(skeletonStyle()).toMatchObject({
        width: '100%',
        height: 16,
        borderRadius: 6,
        backgroundColor: light.role.underlay,
      });
    });

    it('takes a size', () => {
      render(Component({width: 120, height: 80}));

      expect(skeletonStyle()).toMatchObject({width: 120, height: 80});
    });

    it.each([
      ['rectangle', 0],
      ['rounded', 6],
    ] as const)('%s has a radius of %i', (shape, borderRadius) => {
      render(Component({shape}));

      expect(skeletonStyle().borderRadius).toBe(borderRadius);
    });

    it('rounds a circle whatever its size', () => {
      render(Component({shape: 'circle', width: 48, height: 48}));

      expect(skeletonStyle().borderRadius).toBeGreaterThanOrEqual(24);
    });

    it('lets style override the defaults', () => {
      render(Component({style: {borderRadius: 2, marginTop: 8}}));

      expect(skeletonStyle()).toMatchObject({borderRadius: 2, marginTop: 8});
    });
  });

  describe('motion', () => {
    it('pulses while loading', () => {
      render(Component());

      expect(loop).toHaveBeenCalledTimes(1);
    });

    it('does not pulse when animated is false', () => {
      render(Component({animated: false}));

      expect(loop).not.toHaveBeenCalled();
    });

    it('stops pulsing when the system asks to reduce motion', async () => {
      jest
        .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
        .mockResolvedValue(true);
      const stop = jest.fn();
      loop.mockReturnValue({start: jest.fn(), stop, reset: jest.fn()});

      render(Component());
      expect(loop).toHaveBeenCalledTimes(1);

      // The system setting resolves after the first render.
      await act(async () => {});

      expect(stop).toHaveBeenCalledTimes(1);
      expect(loop).toHaveBeenCalledTimes(1);
    });

    it('stops the animation when it unmounts', () => {
      const stop = jest.fn();
      loop.mockReturnValue({start: jest.fn(), stop, reset: jest.fn()});

      render(Component());
      screen.unmount();

      expect(stop).toHaveBeenCalledTimes(1);
    });
  });

  describe('accessibility', () => {
    it('is hidden from assistive technology', () => {
      render(Component());

      expect(screen.queryByTestId('skeleton')).toBeNull();

      const skeleton = getSkeleton();

      expect(skeleton.props.accessible).toBe(false);
      expect(skeleton.props.importantForAccessibility).toBe(
        'no-hide-descendants',
      );
      expect(skeleton.props.accessibilityElementsHidden).toBe(true);
    });
  });
});
