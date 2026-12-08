import React from 'react';
import {Platform, StyleSheet} from 'react-native';
import {render, screen} from '@testing-library/react-native';

import {touchTargetSlop, TouchTargetOverhang} from './touchTarget';

const onPlatform = (os: typeof Platform.OS): void => {
  jest.replaceProperty(Platform, 'OS', os);
};

afterEach(() => jest.restoreAllMocks());

describe('touchTargetSlop', () => {
  it('extends each short side to 44 points', () => {
    expect(touchTargetSlop({width: 24, height: 32})).toEqual({
      top: 6,
      bottom: 6,
      left: 10,
      right: 10,
    });
  });

  it('leaves a side that is long enough, or not given, alone', () => {
    expect(touchTargetSlop({width: 120, height: 34})).toEqual({
      top: 5,
      bottom: 5,
      left: 0,
      right: 0,
    });
    expect(touchTargetSlop({height: 40})).toEqual({
      top: 2,
      bottom: 2,
      left: 0,
      right: 0,
    });
  });

  it('is undefined for a control that is large enough', () => {
    expect(touchTargetSlop({width: 44, height: 56})).toBeUndefined();
    expect(touchTargetSlop({})).toBeUndefined();
  });
});

describe('TouchTargetOverhang', () => {
  const overhang = () =>
    screen.queryByTestId('touch-target-overhang', {
      includeHiddenElements: true,
    });

  it.each(['ios', 'android', 'web'] as const)(
    'overhangs the control by the missing points on %s',
    (os) => {
      onPlatform(os);
      render(<TouchTargetOverhang height={24} width={40} />);

      expect(StyleSheet.flatten(overhang()?.props.style)).toEqual({
        position: 'absolute',
        top: -10,
        bottom: -10,
        start: -2,
        end: -2,
      });
    },
  );

  it('is hidden from assistive technology', () => {
    render(<TouchTargetOverhang height={24} />);

    expect(overhang()?.props['aria-hidden']).toBe(true);
    expect(screen.queryByTestId('touch-target-overhang')).toBeNull();
  });

  it('renders nothing for a control that is large enough', () => {
    render(<TouchTargetOverhang height={48} width={48} />);

    expect(overhang()).toBeNull();
  });
});
