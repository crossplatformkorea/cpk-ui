jest.mock('react-native/Libraries/Utilities/Platform', () => {
  const platform = {
    OS: 'android',
    select: (options: Record<string, unknown>) =>
      options.android ?? options.default,
  };
  return {...platform, default: platform};
});
import React from 'react';
import {fireEvent, render} from '@testing-library/react-native';
import {createComponent} from '../../../../test/testUtils';
import {IconButton} from './IconButton';

describe('Android icon touch target', () => {
  const hitSlopOf = (props: React.ComponentProps<typeof IconButton>): unknown =>
    render(
      createComponent(<IconButton icon="Plus" testID="add" {...props} />),
    ).getByTestId('add').props.hitSlop;

  it.each(['small', 'medium', 'large'] as const)(
    'keeps the default reach of the pressable at %s',
    (size) => {
      expect(hitSlopOf({size})).toEqual({top: 4, bottom: 4, left: 6, right: 6});
    },
  );

  it('reaches 44 points around a button the default does not cover', () => {
    // 8 points of icon and 24 of padding: 32 across.
    expect(hitSlopOf({size: 8})).toEqual({
      top: 6,
      bottom: 6,
      left: 6,
      right: 6,
    });
  });

  it('makes room for the target inside its own wrapper', () => {
    const {getByTestId, rerender} = render(
      createComponent(<IconButton icon="Plus" size="small" testID="add" />),
    );

    // 40 points across: 2 more on every side, taken back by the margin, so
    // a parent that wraps the button tightly does not cut the target off.
    expect(getByTestId('touch-target')).toHaveStyle({margin: -2, padding: 2});

    rerender(
      createComponent(<IconButton icon="Plus" size="large" testID="add" />),
    );

    expect(getByTestId('touch-target')).toHaveStyle({margin: -0, padding: 0});
  });

  it('lets a hitSlop in touchableHighlightProps win', () => {
    expect(hitSlopOf({size: 8, touchableHighlightProps: {hitSlop: 0}})).toBe(0);
  });
});

describe('Android icon feedback', () => {
  it('keeps a transparent circular target and blocks busy presses', () => {
    const onPress = jest.fn();
    const component = (loading: boolean) =>
      createComponent(
        <IconButton
          accessibilityLabel="Add"
          icon="Plus"
          loading={loading}
          onPress={onPress}
          type="text"
          testID="add"
        />,
      );
    const screen = render(component(false));
    expect(screen.getByTestId('button-container')).toHaveStyle({
      backgroundColor: 'transparent',
    });
    expect(screen.getByTestId('add')).toHaveStyle({
      borderRadius: 99,
      overflow: 'hidden',
    });
    expect(screen.getByTestId('add').props.nativeForegroundAndroid).toEqual(
      expect.objectContaining({type: 'RippleAndroid', borderless: false}),
    );
    fireEvent.press(screen.getByTestId('add'));
    expect(onPress).toHaveBeenCalledTimes(1);
    screen.rerender(component(true));
    fireEvent.press(screen.getByTestId('add'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
