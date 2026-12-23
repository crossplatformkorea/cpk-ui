import React, {type ReactElement} from 'react';
import {
  Dimensions,
  I18nManager,
  Platform,
  StyleSheet,
  Text,
} from 'react-native';
import {fireEvent, render, screen, within} from '@testing-library/react-native';

import {createComponent} from '../../../../test/testUtils';
import {light} from '../../../utils/colors';
import {Chip, type ChipProps} from './Chip';

const Component = (props?: Partial<ChipProps>): ReactElement =>
  createComponent(<Chip text="Design" {...props} />);

// jest-expo reports a font scale of 2.
const setFontScale = (fontScale: number): void => {
  jest
    .spyOn(Dimensions, 'get')
    .mockReturnValue({width: 390, height: 844, scale: 2, fontScale});
};

const containerStyle = (): Record<string, unknown> =>
  StyleSheet.flatten(screen.getByTestId('chip').props.style);

describe('[Chip]', () => {
  beforeEach(() => {
    setFontScale(1);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('with larger system text', () => {
    it.each([
      [0.8, 'medium', 32],
      [1, 'medium', 32],
      // 32 and one more line of 19.6 points.
      [2, 'medium', 51.6],
      [2, 'small', 40.8],
    ] as const)('at %f a %s chip is %f tall', (fontScale, size, height) => {
      setFontScale(fontScale);
      render(Component({size, onPress: jest.fn()}));

      const style = containerStyle();

      expect(style.height).toBeCloseTo(height);
      expect(style.borderRadius).toBeCloseTo(height / 2);
      // Past 44 points there is nothing left to extend.
      expect(
        screen.getByTestId('chip').props.hitSlop.top,
      ).toBeGreaterThanOrEqual(0);
    });

    it('keeps the touch target of a chip with a height of its own', () => {
      setFontScale(2);
      render(
        Component({onPress: jest.fn(), styles: {container: {height: 32}}}),
      );

      expect(screen.getByTestId('chip').props.hitSlop.top).toBe(6);
    });

    it('keeps a height given in `styles`', () => {
      setFontScale(2);
      render(Component({styles: {container: {height: 30}}}));

      expect(containerStyle().height).toBe(30);
    });
  });

  describe('content', () => {
    it('shows its text', () => {
      render(Component());

      expect(screen.getByText('Design')).toBeTruthy();
    });

    it('renders the start element before the text', () => {
      render(Component({startElement: <Text testID="start">#</Text>}));

      expect(screen.getByTestId('start')).toBeTruthy();
    });

    it('has no remove button unless onClose is given', () => {
      render(Component());
      expect(screen.queryByTestId('chip-close')).toBeNull();

      screen.rerender(Component({onClose: jest.fn()}));
      expect(screen.getByTestId('chip-close')).toBeTruthy();
    });
  });

  describe('appearance', () => {
    it('is outlined on the page background by default', () => {
      render(Component());

      expect(containerStyle()).toMatchObject({
        backgroundColor: light.bg.basic,
        borderColor: light.role.border,
        borderWidth: 1,
      });
    });

    it.each([
      'primary',
      'secondary',
      'success',
      'danger',
      'warning',
      'info',
    ] as const)('fills with %s when selected', (color) => {
      render(Component({selected: true, color}));

      expect(containerStyle()).toMatchObject({
        backgroundColor: light.button[color].bg,
        borderColor: light.button[color].bg,
      });
    });

    it('does not show the selected fill while disabled', () => {
      render(Component({selected: true, disabled: true}));

      expect(containerStyle().backgroundColor).toBe(light.bg.basic);
      expect(
        StyleSheet.flatten(screen.getByText('Design').props.style).color,
      ).toBe(light.text.disabled);
    });

    it.each([
      ['small', 24],
      ['medium', 32],
    ] as const)('%s is %i points tall and fully rounded', (size, height) => {
      render(Component({size}));

      expect(containerStyle()).toMatchObject({
        height,
        borderRadius: height / 2,
      });
    });

    it.each([
      ['medium', 7],
      ['small', 11],
    ] as const)(
      'extends the press area of a %s chip to a 44 point touch target',
      (size, slop) => {
        render(Component({onPress: jest.fn(), size}));

        // The button is the pill without its two 1 point borders: 30 or 22
        // points tall.
        expect(screen.getByTestId('chip-press').props.hitSlop).toEqual({
          top: slop,
          bottom: slop,
        });
      },
    );

    it('extends the pill of a pressable chip by the slop of its buttons', () => {
      render(Component({onPress: jest.fn()}));
      expect(screen.getByTestId('chip').props.hitSlop).toEqual({
        top: 6,
        bottom: 6,
      });

      screen.rerender(
        Component({onPress: jest.fn(), onClose: jest.fn(), size: 'small'}),
      );
      expect(screen.getByTestId('chip').props.hitSlop).toEqual({
        top: 10,
        bottom: 10,
        right: 8,
      });
    });

    it('adds no slop to a pill that is not pressable', () => {
      render(Component());
      expect(screen.getByTestId('chip').props.hitSlop).toBeUndefined();

      // It would take touches around the text and do nothing with them.
      screen.rerender(Component({onClose: jest.fn()}));
      expect(screen.getByTestId('chip').props.hitSlop).toBeUndefined();
      expect(screen.getByTestId('chip-close').props.hitSlop).toEqual({
        top: 7,
        bottom: 7,
        left: 4,
        right: 8,
      });
    });

    it('puts the slop past the end on the left in a right-to-left layout', () => {
      jest.replaceProperty(I18nManager, 'isRTL', true);

      render(Component({onPress: jest.fn(), onClose: jest.fn()}));

      expect(screen.getByTestId('chip').props.hitSlop).toEqual({
        top: 6,
        bottom: 6,
        left: 8,
      });
      expect(screen.getByTestId('chip-close').props.hitSlop).toEqual({
        top: 7,
        bottom: 7,
        left: 8,
        right: 4,
      });

      jest.restoreAllMocks();
    });

    it('extends both buttons to the same band on the web', () => {
      jest.replaceProperty(Platform, 'OS', 'web');

      render(Component({onPress: jest.fn(), onClose: jest.fn()}));

      const overhangOf = (testID: string): Record<string, unknown> =>
        StyleSheet.flatten(
          within(screen.getByTestId(testID)).getByTestId(
            'touch-target-overhang',
            {
              includeHiddenElements: true,
            },
          ).props.style,
        );

      // Above and below only: the remove button takes nothing from the chip
      // body beside it. A button is 30 points tall inside the borders of the
      // pill, so 7 points on each side make 44.
      expect(overhangOf('chip-press')).toMatchObject({
        top: -7,
        bottom: -7,
        start: -0,
        end: -0,
      });
      expect(overhangOf('chip-close')).toMatchObject({
        top: -7,
        bottom: -7,
        start: -0,
        end: -0,
      });

      screen.rerender(
        Component({onPress: jest.fn(), onClose: jest.fn(), size: 'small'}),
      );
      expect(overhangOf('chip-press')).toMatchObject({top: -11, bottom: -11});
      expect(overhangOf('chip-close')).toMatchObject({top: -11, bottom: -11});

      jest.restoreAllMocks();
    });

    it('extends both buttons with an overhang on native too', () => {
      render(Component({onPress: jest.fn(), onClose: jest.fn()}));

      // `hitSlop` stops at the bounds of the parent; the overhang does not.
      expect(
        screen.getAllByTestId('touch-target-overhang', {
          includeHiddenElements: true,
        }),
      ).toHaveLength(2);
    });
  });

  describe('interaction', () => {
    it('calls onPress', () => {
      const onPress = jest.fn();

      render(Component({onPress}));
      fireEvent.press(screen.getByRole('button', {name: 'Design'}));

      expect(onPress).toHaveBeenCalledTimes(1);
    });

    it('calls onClose without calling onPress', () => {
      const onPress = jest.fn();
      const onClose = jest.fn();

      render(Component({onPress, onClose}));
      fireEvent.press(screen.getByRole('button', {name: 'Remove Design'}));

      expect(onClose).toHaveBeenCalledTimes(1);
      expect(onPress).not.toHaveBeenCalled();
    });

    it('ignores presses while disabled', () => {
      const onPress = jest.fn();
      const onClose = jest.fn();

      render(Component({onPress, onClose, disabled: true}));
      fireEvent.press(screen.getByTestId('chip-press'));
      fireEvent.press(screen.getByTestId('chip-close'));

      expect(onPress).not.toHaveBeenCalled();
      expect(onClose).not.toHaveBeenCalled();
    });
  });

  describe('accessibility', () => {
    it('is static text when it cannot be pressed', () => {
      render(Component());

      expect(screen.getByLabelText('Design').props.accessibilityRole).toBe(
        'text',
      );
      expect(screen.queryByRole('button')).toBeNull();
    });

    it('leaves a static chip to its visible text on the web', () => {
      jest.replaceProperty(Platform, 'OS', 'web');

      render(Component());
      expect(screen.getByText('Design')).toBeTruthy();
      expect(screen.queryByLabelText('Design')).toBeNull();

      screen.rerender(Component({accessibilityLabel: 'Category: design'}));
      expect(screen.getByLabelText('Category: design').props.role).toBe(
        'group',
      );

      jest.restoreAllMocks();
    });

    it('reports the selected state of a toggle', () => {
      render(Component({onPress: jest.fn(), selected: true}));

      expect(
        screen.getByRole('button', {name: 'Design', selected: true}),
      ).toBeTruthy();
    });

    it('reports no selected state when it is not a toggle', () => {
      render(Component({onPress: jest.fn()}));

      expect(screen.getByTestId('chip-press').props.accessibilityState).toEqual(
        {disabled: false},
      );
    });

    it('states whether a toggle is on through aria-pressed on the web', () => {
      jest.replaceProperty(Platform, 'OS', 'web');

      render(Component({onPress: jest.fn(), selected: true}));
      expect(screen.getByTestId('chip-press').props['aria-pressed']).toBe(true);

      screen.rerender(Component({onPress: jest.fn(), selected: false}));
      expect(screen.getByTestId('chip-press').props['aria-pressed']).toBe(
        false,
      );

      screen.rerender(Component({onPress: jest.fn()}));
      expect(
        screen.getByTestId('chip-press').props['aria-pressed'],
      ).toBeUndefined();

      jest.restoreAllMocks();
    });

    it('reports the disabled state', () => {
      render(Component({onPress: jest.fn(), disabled: true}));

      expect(
        screen.getByRole('button', {name: 'Design', disabled: true}),
      ).toBeTruthy();
    });

    it('accepts custom labels for the chip and its remove button', () => {
      render(
        Component({
          onPress: jest.fn(),
          onClose: jest.fn(),
          accessibilityLabel: 'Filter by design',
          closeAccessibilityLabel: 'Clear the design filter',
        }),
      );

      expect(
        screen.getByRole('button', {name: 'Filter by design'}),
      ).toBeTruthy();
      expect(
        screen.getByRole('button', {name: 'Clear the design filter'}),
      ).toBeTruthy();
    });
  });
});
