import React, {type ReactElement} from 'react';
import {
  AccessibilityInfo,
  Animated,
  Dimensions,
  I18nManager,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
} from 'react-native';
import {act, fireEvent, render, screen} from '@testing-library/react-native';

import {createComponent} from '../../../../test/testUtils';
import {light} from '../../../utils/colors';
import {Menu, type MenuProps} from './Menu';
import {placeMenu} from './utils';

// The methods React Native's Jest setup puts on host components. Since
// React Native 0.88 the setup lives in @react-native/jest-preset.

const mockNativeMethodsModule = require('@react-native/jest-preset/jest/MockNativeMethods');
const MockNativeMethods: Record<'measureInWindow' | 'focus', jest.Mock> =
  mockNativeMethodsModule.default ?? mockNativeMethodsModule;

const edit = jest.fn();
const remove = jest.fn();
const items = [
  {text: 'Edit', onPress: edit},
  {text: 'Archive', disabled: true},
  {text: 'Delete', onPress: remove, destructive: true},
];

const Component = (props?: Partial<MenuProps>): ReactElement =>
  createComponent(
    <Menu items={items} onDismiss={jest.fn()} visible {...props}>
      <Text>More</Text>
    </Menu>,
  );

// Hidden elements are included: a modal view hides its surroundings, and the
// menu itself is the modal view.
const menu = (): ReturnType<typeof screen.getByTestId> =>
  screen.getByTestId('menu', {includeHiddenElements: true});

const item = (index: number): ReturnType<typeof screen.getByTestId> =>
  screen.getByTestId(`menu-item-${index}`, {includeHiddenElements: true});

const layoutMenu = (width = 180, height = 148): void => {
  fireEvent(menu(), 'layout', {
    nativeEvent: {layout: {width, height, x: 0, y: 0}},
  });
};

const windowSize = {width: 390, height: 844};

describe('[Menu]', () => {
  beforeEach(() => {
    edit.mockClear();
    remove.mockClear();
    jest
      .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
      .mockResolvedValue(false);
    // The anchor sits near the top left of a 390 by 844 window.
    MockNativeMethods.measureInWindow.mockImplementation(
      (callback: (...rect: number[]) => void) => callback(20, 100, 40, 40),
    );
  });

  afterEach(() => {
    MockNativeMethods.measureInWindow.mockReset();
    jest.restoreAllMocks();
  });

  describe('placeMenu', () => {
    const anchor = {x: 20, y: 100, width: 40, height: 40};
    const size = {width: 180, height: 148};

    it('opens below the anchor, lined up with its start edge', () => {
      expect(
        placeMenu(anchor, size, windowSize, 'bottom-start', false),
      ).toEqual({left: 20, top: 144});
    });

    it('lines up with the end edge', () => {
      const right = {x: 330, y: 100, width: 40, height: 40};

      expect(placeMenu(right, size, windowSize, 'bottom-end', false)).toEqual({
        left: 190,
        top: 144,
      });
    });

    it('swaps start and end in right-to-left layouts', () => {
      const right = {x: 330, y: 100, width: 40, height: 40};

      expect(placeMenu(right, size, windowSize, 'bottom-start', true)).toEqual({
        left: 190,
        top: 144,
      });
    });

    it('opens above when asked', () => {
      const low = {x: 20, y: 600, width: 40, height: 40};

      expect(placeMenu(low, size, windowSize, 'top-start', false)).toEqual({
        left: 20,
        top: 448,
      });
    });

    it('flips above when there is no room below', () => {
      const low = {x: 20, y: 760, width: 40, height: 40};

      expect(placeMenu(low, size, windowSize, 'bottom-start', false).top).toBe(
        608,
      );
    });

    it('flips below when there is no room above', () => {
      expect(placeMenu(anchor, size, windowSize, 'top-start', false).top).toBe(
        144,
      );
    });

    it('stays inside the window', () => {
      const edge = {x: 380, y: 100, width: 40, height: 40};

      expect(
        placeMenu(edge, size, windowSize, 'bottom-start', false).left,
      ).toBe(202);
      expect(
        placeMenu({...anchor, x: -30}, size, windowSize, 'bottom-end', false)
          .left,
      ).toBe(8);
    });
  });

  describe('visibility', () => {
    it('always renders its anchor', () => {
      render(Component({visible: false}));

      expect(screen.getByText('More')).toBeTruthy();
      expect(screen.UNSAFE_getByType(Modal).props.visible).toBe(false);
    });

    it('shows the items next to the anchor once both are measured', () => {
      render(Component());
      layoutMenu();

      expect(StyleSheet.flatten(menu().props.style)).toMatchObject({
        left: 20,
        top: 144,
        backgroundColor: light.bg.basic,
      });
    });

    it('draws in the frame its anchor is measured in', () => {
      // On Android a translucent status bar would start the modal at the top
      // of the screen while an app that is not edge-to-edge measures the
      // anchor below the status bar, opening the menu one bar too high.
      render(Component());

      expect(
        screen.UNSAFE_getByType(Modal).props.statusBarTranslucent,
      ).toBeUndefined();
    });

    it('keeps its measured position in right-to-left layouts', () => {
      // React Native swaps left and right there, so the offset from the left
      // edge has to be given as `end`.
      jest.replaceProperty(I18nManager, 'isRTL', true);
      MockNativeMethods.measureInWindow.mockImplementation(
        (callback: (...rect: number[]) => void) => callback(330, 100, 40, 40),
      );

      render(Component());
      layoutMenu(180, 148);

      const style = StyleSheet.flatten(menu().props.style);

      // The menu spans 190 to 370, ending where the trigger ends.
      expect(style.end).toBe(190);
      expect(style.left).toBeUndefined();
    });

    it('wraps its trigger tightly, so a stretching parent does not widen it', () => {
      render(Component());

      expect(
        StyleSheet.flatten(
          screen.getByTestId('menu-anchor', {includeHiddenElements: true}).props
            .style,
        ).alignSelf,
      ).toBe('flex-start');
    });

    it('takes its place in the layout from styles.anchor', () => {
      render(
        Component({styles: {anchor: {alignSelf: 'flex-end', marginTop: 8}}}),
      );

      expect(
        StyleSheet.flatten(
          screen.getByTestId('menu-anchor', {includeHiddenElements: true}).props
            .style,
        ),
      ).toMatchObject({alignSelf: 'flex-end', marginTop: 8});
    });

    it('scrolls its actions and never grows past the window', () => {
      render(Component());

      const style = StyleSheet.flatten(menu().props.style);

      // The test window is 750 by 1334.
      expect(style).toMatchObject({
        maxHeight: 1318,
        maxWidth: 280,
        minWidth: 160,
      });
      expect(
        screen.UNSAFE_getByType(ScrollView).props.keyboardShouldPersistTaps,
      ).toBe('handled');
    });

    it('stays off screen until it has been measured', () => {
      render(Component());

      expect(StyleSheet.flatten(menu().props.style).left).toBe(-9999);
    });

    it('fades in, unless the system asks to reduce motion', async () => {
      const timing = jest.spyOn(Animated, 'timing');

      render(Component());
      layoutMenu();
      expect(timing).toHaveBeenCalledTimes(1);

      jest
        .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
        .mockResolvedValue(true);
      timing.mockClear();
      screen.unmount();
      render(Component());
      await act(async () => {});
      layoutMenu();

      expect(timing).not.toHaveBeenCalled();
    });

    it('measures the anchor again each time it opens', () => {
      render(Component({visible: false}));
      expect(MockNativeMethods.measureInWindow).not.toHaveBeenCalled();

      screen.rerender(Component({visible: true}));
      screen.rerender(Component({visible: false}));
      screen.rerender(Component({visible: true}));

      expect(MockNativeMethods.measureInWindow).toHaveBeenCalledTimes(2);
    });

    it('follows the anchor when the window changes size while it is open', () => {
      const deviceScreen = Dimensions.get('screen');
      const window = Dimensions.get('window');

      render(Component());
      layoutMenu();
      // The device is turned: the same button is somewhere else now.
      MockNativeMethods.measureInWindow.mockImplementation(
        (callback: (...rect: number[]) => void) => callback(500, 60, 40, 40),
      );

      try {
        act(() => {
          Dimensions.set({
            screen: deviceScreen,
            window: {width: 844, height: 390, scale: 2, fontScale: 1},
          });
        });

        expect(StyleSheet.flatten(menu().props.style)).toMatchObject({
          left: 500,
          top: 104,
        });
      } finally {
        act(() => Dimensions.set({screen: deviceScreen, window}));
      }
    });
  });

  describe('choosing', () => {
    it('closes the menu, then runs the action', () => {
      const order: string[] = [];
      const onDismiss = jest.fn(() => order.push('dismiss'));
      edit.mockImplementation(() => order.push('action'));

      render(Component({onDismiss}));
      fireEvent.press(item(0));

      expect(order).toEqual(['dismiss', 'action']);
    });

    it('ignores a disabled action', () => {
      const onDismiss = jest.fn();

      render(Component({onDismiss}));
      fireEvent.press(item(1));

      expect(onDismiss).not.toHaveBeenCalled();
    });

    it('colors destructive and disabled actions', () => {
      render(Component());

      const color = (text: string): unknown =>
        StyleSheet.flatten(
          screen.getByText(text, {includeHiddenElements: true}).props.style,
        ).color;

      expect(color('Edit')).toBe(light.text.basic);
      expect(color('Archive')).toBe(light.text.disabled);
      expect(color('Delete')).toBe(light.role.danger);
    });
  });

  describe('dismissing', () => {
    it.each([
      [
        'a press outside',
        () =>
          fireEvent.press(
            screen.getByTestId('menu-backdrop', {includeHiddenElements: true}),
          ),
      ],
      [
        'the back button or Escape',
        () => screen.UNSAFE_getByType(Modal).props.onRequestClose(),
      ],
      [
        'the VoiceOver escape gesture',
        () => fireEvent(menu(), 'accessibilityEscape'),
      ],
    ])('asks to close on %s', (_name, dismiss) => {
      const onDismiss = jest.fn();

      render(Component({onDismiss}));
      dismiss();

      expect(onDismiss).toHaveBeenCalledTimes(1);
    });
  });

  describe('keyboard on the web', () => {
    const press = (index: number, key: string): jest.Mock => {
      const preventDefault = jest.fn();

      item(index).props.onKeyDown({key, preventDefault});

      return preventDefault;
    };

    beforeEach(() => {
      jest.replaceProperty(Platform, 'OS', 'web');
      MockNativeMethods.focus.mockClear();
    });

    it('moves focus with the arrow keys, skipping disabled actions', () => {
      render(Component());

      expect(press(0, 'ArrowDown')).toHaveBeenCalled();
      expect(press(2, 'ArrowDown')).toHaveBeenCalled();
      expect(press(0, 'ArrowUp')).toHaveBeenCalled();
      expect(press(0, 'End')).toHaveBeenCalled();
      expect(press(2, 'Home')).toHaveBeenCalled();
      expect(MockNativeMethods.focus).toHaveBeenCalledTimes(5);
    });

    it('leaves other keys alone', () => {
      render(Component());

      expect(press(0, 'Tab')).not.toHaveBeenCalled();
      expect(MockNativeMethods.focus).not.toHaveBeenCalled();
      expect(edit).not.toHaveBeenCalled();
    });

    it('chooses the focused action with Space', () => {
      const onDismiss = jest.fn();

      render(Component({onDismiss}));

      // Space would scroll the page if the action did not take it.
      expect(press(0, ' ')).toHaveBeenCalled();
      expect(onDismiss).toHaveBeenCalledTimes(1);
      expect(edit).toHaveBeenCalledTimes(1);
    });

    it('does not choose a disabled action with Space', () => {
      const onDismiss = jest.fn();
      const archive = jest.fn();

      render(
        Component({
          items: [{text: 'Archive', disabled: true, onPress: archive}],
          onDismiss,
        }),
      );

      expect(press(0, ' ')).not.toHaveBeenCalled();
      expect(onDismiss).not.toHaveBeenCalled();
      expect(archive).not.toHaveBeenCalled();
    });

    it('focuses the first enabled action when it opens', () => {
      render(Component({items: [{text: 'Archive', disabled: true}, ...items]}));
      expect(MockNativeMethods.focus).not.toHaveBeenCalled();

      layoutMenu();

      expect(MockNativeMethods.focus).toHaveBeenCalledTimes(1);
    });

    it('places the menu when the platform reports no direction', () => {
      // react-native-web has no I18nManager.isRTL.
      jest.replaceProperty(
        I18nManager,
        'isRTL',
        undefined as unknown as boolean,
      );
      MockNativeMethods.measureInWindow.mockImplementation(
        (callback: (...rect: number[]) => void) => callback(200, 100, 134, 44),
      );

      render(Component({placement: 'bottom-end'}));
      layoutMenu(160, 148);

      expect(StyleSheet.flatten(menu().props.style).left).toBe(174);
    });
  });

  describe('accessibility', () => {
    it('is a labelled menu of menu items', () => {
      render(Component({accessibilityLabel: 'Project actions'}));

      expect(menu().props).toMatchObject({
        role: 'menu',
        accessibilityLabel: 'Project actions',
        accessibilityViewIsModal: true,
      });
      expect(item(0).props).toMatchObject({
        accessibilityRole: 'menuitem',
        accessibilityLabel: 'Edit',
        accessibilityState: {disabled: false},
      });
      expect(item(1).props.accessibilityState).toEqual({disabled: true});
    });

    it('keeps the area outside out of the focus order', () => {
      render(Component());

      expect(
        screen.getByTestId('menu-backdrop', {includeHiddenElements: true})
          .props,
      ).toMatchObject({accessible: false, tabIndex: -1});
    });
  });
});
