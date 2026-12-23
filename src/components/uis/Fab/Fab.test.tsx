import React, {type ReactElement} from 'react';
import {AccessibilityInfo, Animated, StyleSheet} from 'react-native';
import {act, fireEvent, render} from '@testing-library/react-native';

import {createComponent, renderedContent} from '../../../../test/testUtils';
import type {IconName} from '../../..';
import {Fab, type FabProps} from './Fab';

const Component = (props: FabProps): ReactElement =>
  createComponent(<Fab {...props} />);

// A module constant, as an application usually writes its actions.
const ACTIONS: IconName[] = ['AppleLogo', 'AndroidLogo'];

describe('[Fab]', () => {
  beforeEach(() => {
    // The shared mock keeps the last value a test gave it.
    jest
      .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
      .mockResolvedValue(false);
  });

  describe('spread of the open actions', () => {
    const lift = (screen: ReturnType<typeof render>, icon: IconName): unknown =>
      StyleSheet.flatten(screen.getByTestId(`fab-item-${icon}`).props.style)
        .transform;

    const measure = (screen: ReturnType<typeof render>, height: number): void =>
      // The handler is on the view around the main button.
      fireEvent(screen.getByTestId('fab-toggle'), 'layout', {
        nativeEvent: {layout: {height}},
      });

    // The native driver does not move values in Jest, so a transition lands
    // on its end value here.
    let timing: jest.SpyInstance;

    beforeEach(() => {
      timing = jest
        .spyOn(Animated, 'timing')
        .mockImplementation((value, {toValue}) => ({
          start: (onEnd) => {
            if (
              value instanceof Animated.Value &&
              typeof toValue === 'number'
            ) {
              value.setValue(toValue);
            }

            onEnd?.({finished: true});
          },
          stop: () => undefined,
          reset: () => undefined,
        }));
    });

    afterEach(() => {
      timing.mockRestore();
    });

    it('follows the measured button height with a stable icons array', () => {
      const screen = render(
        Component({
          animationDuration: 0,
          icons: ACTIONS,
          isActive: true,
          onPressFab: () => {},
        }),
      );

      measure(screen, 48);

      // One button height and the default gap of 12 between two actions.
      expect(lift(screen, 'AppleLogo')).toEqual([{translateY: -60}]);
      expect(lift(screen, 'AndroidLogo')).toEqual([{translateY: -120}]);
    });

    it('uses the given gap', () => {
      const screen = render(
        Component({
          animationDuration: 0,
          gap: 20,
          icons: ACTIONS,
          isActive: true,
          onPressFab: () => {},
        }),
      );

      measure(screen, 40);

      expect(lift(screen, 'AndroidLogo')).toEqual([{translateY: -120}]);
    });
  });

  describe('accessible names', () => {
    it('names the main button with the given labels', () => {
      const props: FabProps = {
        icons: ACTIONS,
        labels: {open: '작업 열기', close: '작업 닫기'},
        onPressFab: () => {},
      };
      const screen = render(Component(props));

      expect(screen.getByTestId('fab-toggle').props.accessibilityLabel).toBe(
        '작업 열기',
      );

      screen.rerender(Component({...props, isActive: true}));

      expect(screen.getByTestId('fab-toggle').props.accessibilityLabel).toBe(
        '작업 닫기',
      );
    });

    it('falls back to the label in iconButtonProps for a name left out', () => {
      const props: FabProps = {
        iconButtonProps: {accessibilityLabel: 'Actions'},
        labels: {open: 'New note'},
        onPressFab: () => {},
      };
      const screen = render(Component(props));

      expect(screen.getByTestId('fab-toggle').props.accessibilityLabel).toBe(
        'New note',
      );

      screen.rerender(Component({...props, isActive: true}));

      expect(screen.getByTestId('fab-toggle').props.accessibilityLabel).toBe(
        'Actions',
      );
    });

    it('names an action by its label and reports its icon name', () => {
      const onPressItem = jest.fn();
      const screen = render(
        Component({
          icons: [
            {icon: 'MagnifyingGlass', accessibilityLabel: 'Search'},
            'Heart',
          ],
          isActive: true,
          onPressFab: () => {},
          onPressItem,
        }),
      );

      expect(screen.getByTestId('fab-item-MagnifyingGlass')).toBeTruthy();
      fireEvent.press(screen.getByRole('button', {name: 'Search'}));
      expect(onPressItem).toHaveBeenLastCalledWith('MagnifyingGlass');

      // A plain name is announced and reported as before.
      fireEvent.press(screen.getByRole('button', {name: 'Heart'}));
      expect(onPressItem).toHaveBeenLastCalledWith('Heart');
    });

    it('keeps the label of an action over the one in iconButtonProps', () => {
      const screen = render(
        Component({
          iconButtonProps: {accessibilityLabel: 'Action'},
          icons: [{icon: 'Gear', accessibilityLabel: 'Settings'}, 'Heart'],
          isActive: true,
          onPressFab: () => {},
        }),
      );

      expect(screen.getByTestId('Gear').props.accessibilityLabel).toBe(
        'Settings',
      );
      expect(screen.getByTestId('Heart').props.accessibilityLabel).toBe(
        'Action',
      );
    });
  });

  it('puts the main button before the actions and keeps it above them', () => {
    const screen = render(
      Component({icons: ACTIONS, isActive: true, onPressFab: () => {}}),
    );

    expect(
      screen.getAllByRole('button').map((button) => button.props.testID),
    ).toEqual(['fab-toggle', 'AppleLogo', 'AndroidLogo']);
    // The view around the main button is the first animated view.
    expect(
      StyleSheet.flatten(
        screen.UNSAFE_getAllByType(Animated.View)[0].props.style,
      ),
    ).toMatchObject({zIndex: 1});
  });

  describe('reduced motion', () => {
    it('animates for the given duration by default', async () => {
      const timing = jest.spyOn(Animated, 'timing');
      const props: FabProps = {icons: ACTIONS, onPressFab: () => {}};
      const screen = render(Component(props));

      await act(async () => {});
      timing.mockClear();
      screen.rerender(Component({...props, isActive: true}));

      expect(timing).toHaveBeenCalledTimes(2);
      expect(timing).toHaveBeenLastCalledWith(
        expect.anything(),
        expect.objectContaining({duration: 200, toValue: 1}),
      );
    });

    it('moves at once when the system asks to reduce motion', async () => {
      jest
        .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
        .mockResolvedValue(true);
      const timing = jest.spyOn(Animated, 'timing');
      const props: FabProps = {icons: ACTIONS, onPressFab: () => {}};
      const screen = render(Component(props));

      await act(async () => {});
      timing.mockClear();
      screen.rerender(Component({...props, isActive: true}));

      expect(timing).toHaveBeenCalledTimes(2);
      expect(timing).toHaveBeenLastCalledWith(
        expect.anything(),
        expect.objectContaining({duration: 0, toValue: 1}),
      );
    });
  });

  it('hides collapsed actions from interaction and accessibility', () => {
    const {getByTestId} = render(
      Component({
        icons: ['AppleLogo', 'AndroidLogo'],
        isActive: false,
        onPressFab: () => {},
      }),
    );

    const hiddenItem = getByTestId('fab-item-AppleLogo', {
      includeHiddenElements: true,
    });

    expect(hiddenItem).toHaveStyle({
      pointerEvents: 'none',
    });
    expect(hiddenItem.props.accessibilityElementsHidden).toBe(true);
    expect(hiddenItem.props['aria-hidden']).toBe(true);
    expect(
      getByTestId('AppleLogo', {includeHiddenElements: true}).props
        .accessibilityState.disabled,
    ).toBe(true);
    expect(getByTestId('fab-toggle').props.accessibilityLabel).toBe(
      'Open actions',
    );
    expect(getByTestId('fab-toggle').props.accessibilityState.expanded).toBe(
      false,
    );
  });

  it('keeps the colors of the actions while they slide back', () => {
    let finish: (() => void) | undefined;
    const parallel = jest.spyOn(Animated, 'parallel').mockImplementation(
      () =>
        ({
          start: (onEnd?: (result: {finished: boolean}) => void) => {
            finish = () => onEnd?.({finished: true});
          },
        }) as Animated.CompositeAnimation,
    );
    const onPressItem = jest.fn();
    const fab = (isActive: boolean): ReactElement =>
      Component({
        icons: ACTIONS,
        isActive,
        onPressFab: () => {},
        onPressItem,
      });
    const disabled = (): unknown =>
      screen.getByTestId('AppleLogo', {includeHiddenElements: true}).props
        .accessibilityState.disabled;
    const screen = render(fab(true));

    act(() => finish?.());
    screen.rerender(fab(false));

    // Still on screen: a disabled look would flash gray on the way back.
    expect(disabled()).toBe(false);
    // It takes no press on the way, though.
    fireEvent.press(
      screen.getByTestId('AppleLogo', {includeHiddenElements: true}),
    );
    expect(onPressItem).not.toHaveBeenCalled();

    act(() => finish?.());

    expect(disabled()).toBe(true);
    parallel.mockRestore();
  });

  it('exposes expanded actions and state', () => {
    const {getByTestId} = render(
      Component({
        icons: ['AppleLogo'],
        isActive: true,
        onPressFab: () => {},
      }),
    );

    expect(getByTestId('fab-item-AppleLogo')).toHaveStyle({
      pointerEvents: 'auto',
    });
    expect(
      getByTestId('fab-item-AppleLogo').props.accessibilityElementsHidden,
    ).toBe(false);
    expect(getByTestId('fab-item-AppleLogo').props['aria-hidden']).toBe(false);
    expect(getByTestId('AppleLogo').props.accessibilityState.disabled).toBe(
      false,
    );
    expect(getByTestId('fab-toggle').props.accessibilityLabel).toBe(
      'Close actions',
    );
    expect(getByTestId('fab-toggle').props.accessibilityState.expanded).toBe(
      true,
    );
  });

  it('should render', async () => {
    let count = 0;
    let items: IconName[] = ['AndroidLogo', 'AppleLogo'];
    // let resItem: FabItem;

    const {getByTestId} = render(
      Component({
        icons: items,
        isActive: true,
        onPressItem: () => {
          count += 1;
          // resItem = fab;
        },
        onPressFab: () => {},
      }),
    );

    expect(count).toBe(0);
    fireEvent.press(getByTestId('AndroidLogo'));
    expect(count).toBe(1);
    // expect(resItem.id).toBe(item.id);
  });

  it('should render custom Fab', async () => {
    const testingLib = render(
      Component({
        icons: ['AppleLogo', 'AndroidLogo'],
        isActive: true,
        onPressItem: () => {},
        onPressFab: () => {},
      }),
    );

    const json = testingLib.toJSON();

    expect(renderedContent(json)).toBeTruthy();
  });

  describe('sizes', () => {
    it('should render with small size', async () => {
      const testingLib = render(
        Component({
          icons: ['AppleLogo', 'AndroidLogo'],
          buttonSize: 'small',
          isActive: true,
          onPressItem: () => {},
          onPressFab: () => {},
        }),
      );

      const json = testingLib.toJSON();
      expect(renderedContent(json)).toBeTruthy();
    });

    it('should render with medium size', async () => {
      const testingLib = render(
        Component({
          icons: ['AppleLogo', 'AndroidLogo'],
          buttonSize: 'medium',
          isActive: true,
          onPressItem: () => {},
          onPressFab: () => {},
        }),
      );

      const json = testingLib.toJSON();
      expect(renderedContent(json)).toBeTruthy();
    });

    it('should render with large size', async () => {
      const testingLib = render(
        Component({
          icons: ['AppleLogo', 'AndroidLogo'],
          buttonSize: 'large',
          isActive: true,
          onPressItem: () => {},
          onPressFab: () => {},
        }),
      );

      const json = testingLib.toJSON();
      expect(renderedContent(json)).toBeTruthy();
    });

    it('should render with custom numeric size', async () => {
      const testingLib = render(
        Component({
          icons: ['AppleLogo', 'AndroidLogo'],
          buttonSize: 64,
          isActive: true,
          onPressItem: () => {},
          onPressFab: () => {},
        }),
      );

      const json = testingLib.toJSON();
      expect(renderedContent(json)).toBeTruthy();
    });
  });
});
