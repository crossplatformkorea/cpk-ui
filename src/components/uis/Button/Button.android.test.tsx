jest.mock('react-native/Libraries/Utilities/Platform', () => {
  const platform = {
    OS: 'android',
    select: (options: Record<string, unknown>) =>
      options.android ?? options.default,
  };
  return {...platform, default: platform};
});

import React from 'react';
import {View} from 'react-native';
import {fireEvent, render, within} from '@testing-library/react-native';
import {createComponent} from '../../../../test/testUtils';
import {Button} from './Button';

describe('Android button hit slop', () => {
  const hitSlopOf = (
    hitSlop?: React.ComponentProps<typeof Button>['hitSlop'],
  ): unknown =>
    render(
      createComponent(
        <Button hitSlop={hitSlop} onPress={jest.fn()} testID="save" />,
      ),
    ).getByTestId('save').props.hitSlop;

  it('is 8 points on every side by default', () => {
    expect(hitSlopOf()).toEqual({top: 8, bottom: 8, left: 8, right: 8});
  });

  it.each([null, 0])('has none with %p, as on iOS', (hitSlop) => {
    expect(hitSlopOf(hitSlop)).toBe(0);
  });
});

describe('Android button feedback', () => {
  it('clips one foreground ripple to the button and preserves parents while busy', () => {
    const onPress = jest.fn();
    const renderButton = (loading: boolean) =>
      createComponent(
        <Button
          borderRadius={28}
          loading={loading}
          onPress={onPress}
          text="Create project"
          testID="create"
        />,
      );
    const screen = render(renderButton(false));
    // React Native hands the host view the ripple it draws: one, in the
    // foreground, inside the bounds of the view.
    const {nativeBackgroundAndroid, nativeForegroundAndroid} =
      screen.getByTestId('create').props;
    expect(nativeForegroundAndroid).toEqual(
      expect.objectContaining({type: 'RippleAndroid', borderless: false}),
    );
    expect(nativeBackgroundAndroid).toBeUndefined();
    expect(screen.getByTestId('create')).toHaveStyle({
      borderRadius: 28,
      overflow: 'hidden',
    });
    const content = screen.getByTestId('button-container');
    const parents = within(content).UNSAFE_getAllByType(View);
    fireEvent.press(screen.getByTestId('create'));
    expect(onPress).toHaveBeenCalledTimes(1);
    screen.rerender(renderButton(true));
    expect(screen.getByTestId('loading-view')).toBe(content);
    for (const parent of parents)
      expect(within(content).UNSAFE_getAllByType(View)).toContain(parent);
    fireEvent.press(screen.getByTestId('create'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
