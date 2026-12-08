import React, {type ReactElement} from 'react';
import {
  AccessibilityInfo,
  Animated,
  I18nManager,
  Platform,
  StyleSheet,
} from 'react-native';
import {act, fireEvent, render, screen} from '@testing-library/react-native';

import {createComponent} from '../../../../test/testUtils';
import {light} from '../../../utils/colors';
import {Tabs, type TabsProps} from './Tabs';
import {nextEnabledIndex} from './utils';

const values = [
  {value: 'overview', text: 'Overview'},
  {value: 'activity', text: 'Activity'},
  {value: 'billing', text: 'Billing', disabled: true},
  {value: 'settings', text: 'Settings'},
];

const Component = (props?: Partial<TabsProps<string>>): ReactElement =>
  createComponent(<Tabs selectedValue="overview" values={values} {...props} />);

const tab = (value: string): ReturnType<typeof screen.getByTestId> =>
  screen.getByTestId(`tabs-tab-${value}`);

const layoutTab = (value: string, x: number, width: number): void => {
  fireEvent(tab(value), 'layout', {
    nativeEvent: {layout: {x, width, y: 0, height: 44}},
  });
};

const textColor = (text: string): unknown =>
  StyleSheet.flatten(screen.getByText(text).props.style).color;

describe('[Tabs]', () => {
  beforeEach(() => {
    jest
      .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
      .mockResolvedValue(false);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('nextEnabledIndex', () => {
    it.each([
      [0, 1, 1],
      [1, 1, 3],
      [3, 1, 0],
      [0, -1, 3],
      [3, -1, 1],
      [-1, 1, 0],
      [4, -1, 3],
    ] as const)('from %i by %i is %i', (from, step, expected) => {
      expect(nextEnabledIndex(values, from, step)).toBe(expected);
    });

    it('stays put when no other tab is enabled', () => {
      const onlyOne = [{disabled: true}, {}, {disabled: true}];

      expect(nextEnabledIndex(onlyOne, 1, 1)).toBe(1);
      expect(nextEnabledIndex([], 0, 1)).toBe(0);
    });
  });

  describe('selection', () => {
    it('reports the pressed tab', () => {
      const onValueChange = jest.fn();

      render(Component({onValueChange}));
      fireEvent.press(screen.getByRole('tab', {name: 'Activity'}));

      expect(onValueChange).toHaveBeenCalledWith('activity');
    });

    it('ignores a disabled tab', () => {
      const onValueChange = jest.fn();

      render(Component({onValueChange}));
      fireEvent.press(tab('billing'));

      expect(onValueChange).not.toHaveBeenCalled();
    });

    it('colors the selected, the other and the disabled tabs', () => {
      render(Component({color: 'info'}));

      expect(textColor('Overview')).toBe(light.button.info.bg);
      expect(textColor('Activity')).toBe(light.text.placeholder);
      expect(textColor('Billing')).toBe(light.text.disabled);
    });

    it('draws a pale fill in its page color, so the selected tab stays readable', () => {
      render(Component({color: 'warning'}));

      expect(textColor('Overview')).toBe(light.role.warning);
    });
  });

  describe('indicator', () => {
    it('underlines the selected tab itself until it has been measured', () => {
      render(Component());

      expect(screen.queryByTestId('tabs-indicator')).toBeNull();
      expect(
        StyleSheet.flatten(tab('overview').props.style).borderBottomColor,
      ).toBe(light.button.primary.bg);
    });

    it('sits under the selected tab once measured, without animating in', () => {
      const timing = jest.spyOn(Animated, 'timing');

      render(Component());
      layoutTab('overview', 0, 100);

      const {transform, backgroundColor} = StyleSheet.flatten(
        screen.getByTestId('tabs-indicator').props.style,
      );

      expect(backgroundColor).toBe(light.button.primary.bg);
      expect(transform).toEqual([{translateX: 50}, {scaleX: 100}]);
      expect(timing).not.toHaveBeenCalled();
    });

    it('keeps its measured position in right-to-left layouts', () => {
      // React Native swaps left and right there; the tab positions it
      // slides to are measured from the left.
      jest.replaceProperty(I18nManager, 'isRTL', true);

      render(Component());
      layoutTab('overview', 0, 100);

      const style = StyleSheet.flatten(
        screen.getByTestId('tabs-indicator').props.style,
      );

      expect(style.end).toBe(-0.5);
      expect(style.left).toBeUndefined();
    });

    it('slides to a newly selected tab', () => {
      render(Component());
      layoutTab('overview', 0, 100);
      layoutTab('activity', 100, 80);
      const timing = jest.spyOn(Animated, 'timing');

      screen.rerender(Component({selectedValue: 'activity'}));

      // The center and the width of the new tab, on the native driver.
      expect(timing.mock.calls.map(([, config]) => config.toValue)).toEqual([
        140, 80,
      ]);
      expect(timing.mock.calls[0][1].useNativeDriver).toBe(true);
    });

    it('jumps when the system asks to reduce motion', async () => {
      jest
        .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
        .mockResolvedValue(true);

      render(Component());
      await act(async () => {});
      layoutTab('overview', 0, 100);
      layoutTab('activity', 100, 80);
      const timing = jest.spyOn(Animated, 'timing');

      screen.rerender(Component({selectedValue: 'activity'}));

      expect(timing).not.toHaveBeenCalled();
      expect(
        StyleSheet.flatten(screen.getByTestId('tabs-indicator').props.style)
          .transform,
      ).toEqual([{translateX: 140}, {scaleX: 80}]);
    });
  });

  describe('layout', () => {
    it('shares the width between tabs when fixed', () => {
      render(Component());

      expect(StyleSheet.flatten(tab('overview').props.style).flex).toBe(1);
    });

    describe('fixed, in a parent that does not stretch the bar', () => {
      const layoutLabel = (text: string, width: number): void => {
        fireEvent(screen.getByText(text), 'layout', {
          nativeEvent: {layout: {x: 16, y: 12, width, height: 20}},
        });
      };

      it('keeps sharing the width while the labels have room', () => {
        render(Component());
        layoutLabel('Overview', 61);

        expect(StyleSheet.flatten(tab('overview').props.style)).toMatchObject({
          flex: 1,
        });
        expect(
          StyleSheet.flatten(tab('overview').props.style).flexBasis,
        ).toBeUndefined();
      });

      it('sizes every tab by its content once a label has no room', () => {
        render(Component());
        layoutLabel('Overview', 0);

        values.forEach((item) => {
          expect(StyleSheet.flatten(tab(item.value).props.style)).toMatchObject(
            {flex: 0, flexBasis: 'auto', flexGrow: 1, flexShrink: 1},
          );
        });
      });

      it('measures no label when scrollable', () => {
        render(Component({layout: 'scrollable'}));

        expect(screen.getByText('Overview').props.onLayout).toBeUndefined();
      });
    });

    it('sizes tabs to their text when scrollable', () => {
      render(Component({layout: 'scrollable'}));

      expect(
        StyleSheet.flatten(tab('overview').props.style).flex,
      ).toBeUndefined();
      expect(screen.getByTestId('tabs-list').props).toMatchObject({
        accessibilityRole: 'tablist',
        horizontal: true,
      });
    });
  });

  describe('keyboard on the web', () => {
    const press = (value: string, key: string): jest.Mock => {
      const preventDefault = jest.fn();

      tab(value).props.onKeyDown({key, preventDefault});

      return preventDefault;
    };

    beforeEach(() => {
      jest.replaceProperty(Platform, 'OS', 'web');
    });

    it('moves with the arrow keys, skipping disabled tabs and wrapping', () => {
      const onValueChange = jest.fn();

      render(Component({onValueChange, selectedValue: 'activity'}));

      expect(press('activity', 'ArrowRight')).toHaveBeenCalled();
      expect(onValueChange).toHaveBeenLastCalledWith('settings');

      press('activity', 'ArrowLeft');
      expect(onValueChange).toHaveBeenLastCalledWith('overview');

      press('settings', 'ArrowRight');
      expect(onValueChange).toHaveBeenLastCalledWith('overview');
    });

    it('jumps to the first and last enabled tabs with Home and End', () => {
      const onValueChange = jest.fn();

      render(Component({onValueChange, selectedValue: 'activity'}));

      press('activity', 'End');
      expect(onValueChange).toHaveBeenLastCalledWith('settings');

      press('activity', 'Home');
      expect(onValueChange).toHaveBeenLastCalledWith('overview');
    });

    it('swaps the arrow keys where the browser lays the tabs out right to left', () => {
      (globalThis as {getComputedStyle?: unknown}).getComputedStyle = () => ({
        direction: 'rtl',
      });
      const onValueChange = jest.fn();

      render(Component({onValueChange, selectedValue: 'activity'}));
      tab('activity').props.onKeyDown({
        key: 'ArrowLeft',
        preventDefault: jest.fn(),
        currentTarget: {},
      });

      expect(onValueChange).toHaveBeenLastCalledWith('settings');

      delete (globalThis as {getComputedStyle?: unknown}).getComputedStyle;
    });

    it('leaves other keys alone', () => {
      const onValueChange = jest.fn();

      render(Component({onValueChange}));

      expect(press('overview', 'Tab')).not.toHaveBeenCalled();
      expect(onValueChange).not.toHaveBeenCalled();
    });
  });

  describe('accessibility', () => {
    it('is a labelled tab list that does not swallow its tabs', () => {
      render(Component({accessibilityLabel: 'Account sections'}));

      const list = screen.getByTestId('tabs');

      expect(list.props).toMatchObject({
        accessibilityRole: 'tablist',
        accessibilityLabel: 'Account sections',
      });
      // An accessible container would hide the tabs from VoiceOver.
      expect(list.props.accessible).toBeUndefined();
    });

    it('marks the selected and the disabled tabs', () => {
      render(Component());

      expect(
        screen.getByRole('tab', {name: 'Overview', selected: true}),
      ).toBeTruthy();
      expect(
        screen.getByRole('tab', {name: 'Activity', selected: false}),
      ).toBeTruthy();
      expect(tab('billing').props.accessibilityState).toEqual({
        selected: false,
        disabled: true,
      });
    });

    it('keeps only the selected tab in the tab order', () => {
      render(Component());

      expect(tab('overview').props.tabIndex).toBe(0);
      expect(tab('activity').props.tabIndex).toBe(-1);
    });
  });
});
