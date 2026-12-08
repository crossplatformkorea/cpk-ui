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
import {Icon} from '../Icon/Icon';
import {IconButton} from './IconButton';

// The reach of the pressable itself, which covers the named sizes.
const defaultReach = {top: 4, bottom: 4, left: 6, right: 6};

// The wrapper is larger than the button by the reach, and overflows the view
// around it by the same amount.
const reach = (
  vertical: number,
  horizontal: number,
): Record<string, number> => ({
  marginVertical: -vertical,
  marginHorizontal: -horizontal,
  paddingVertical: vertical,
  paddingHorizontal: horizontal,
});
const noReach = reach(0, 0);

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
    expect(getByTestId('touch-target')).toHaveStyle(reach(2, 2));

    rerender(
      createComponent(<IconButton icon="Plus" size="large" testID="add" />),
    );

    expect(getByTestId('touch-target')).toHaveStyle(noReach);
  });

  it('lets a hitSlop in touchableHighlightProps win', () => {
    expect(hitSlopOf({size: 8, touchableHighlightProps: {hitSlop: 0}})).toBe(0);
  });

  it('gives a hitSlop from the caller no room of its own', () => {
    const {getByTestId} = render(
      createComponent(
        <IconButton
          icon="Plus"
          size={8}
          testID="add"
          touchableHighlightProps={{hitSlop: 1}}
        />,
      ),
    );

    // 32 points across. Without the slop the wrapper reaches 6 points out.
    expect(getByTestId('add').props.hitSlop).toBe(1);
    expect(getByTestId('touch-target')).toHaveStyle(noReach);
  });

  it('keeps its own target for a hitSlop that is undefined', () => {
    const {getByTestId} = render(
      createComponent(
        <IconButton
          icon="Plus"
          size={8}
          testID="add"
          touchableHighlightProps={{hitSlop: undefined}}
        />,
      ),
    );

    expect(getByTestId('add').props.hitSlop).toEqual({
      top: 6,
      bottom: 6,
      left: 6,
      right: 6,
    });
    expect(getByTestId('touch-target')).toHaveStyle(reach(6, 6));
  });

  describe('with an iconElement', () => {
    const element = <Icon name="Plus" size={10} />;
    const layOut = (
      view: ReturnType<typeof render>,
      width: number,
      height: number,
    ): void => {
      fireEvent(view.getByTestId('button-container'), 'layout', {
        nativeEvent: {layout: {x: 0, y: 0, width, height}},
      });
    };

    it('measures the surface the element draws', () => {
      const view = render(
        createComponent(<IconButton iconElement={element} testID="add" />),
      );

      // `medium` would be 48 points across: the default reach is enough.
      expect(view.getByTestId('add').props.hitSlop).toEqual(defaultReach);
      expect(view.getByTestId('touch-target')).toHaveStyle(noReach);

      // A 10 point element and 12 points of padding on each side.
      layOut(view, 34, 34);

      expect(view.getByTestId('add').props.hitSlop).toEqual({
        top: 5,
        bottom: 5,
        left: 5,
        right: 5,
      });
      expect(view.getByTestId('touch-target')).toHaveStyle(reach(5, 5));
    });

    it('measures each side by itself', () => {
      const view = render(
        createComponent(<IconButton iconElement={element} testID="add" />),
      );

      layOut(view, 60, 30);

      expect(view.getByTestId('add').props.hitSlop).toEqual({
        top: 7,
        bottom: 7,
        left: 0,
        right: 0,
      });
      expect(view.getByTestId('touch-target')).toHaveStyle(reach(7, 0));
    });

    it('adds nothing around an element that draws a large surface', () => {
      const view = render(
        createComponent(
          <IconButton iconElement={element} size={8} testID="add" />,
        ),
      );

      layOut(view, 64, 64);

      expect(view.getByTestId('add').props.hitSlop).toEqual(defaultReach);
      expect(view.getByTestId('touch-target')).toHaveStyle(noReach);
    });

    it('does not measure the default icon', () => {
      const view = render(
        createComponent(<IconButton icon="Plus" testID="add" />),
      );

      expect(
        view.getByTestId('button-container').props.onLayout,
      ).toBeUndefined();
    });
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
