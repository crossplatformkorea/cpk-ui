import React, {type ReactElement} from 'react';
import {Platform, StyleSheet, Text} from 'react-native';
import {fireEvent, render, screen} from '@testing-library/react-native';

import {createComponent} from '../../../../test/testUtils';
import {light} from '../../../utils/colors';
import {Chip, type ChipProps} from './Chip';

const Component = (props?: Partial<ChipProps>): ReactElement =>
  createComponent(<Chip text="Design" {...props} />);

const containerStyle = (): Record<string, unknown> =>
  StyleSheet.flatten(screen.getByTestId('chip').props.style);

describe('[Chip]', () => {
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

    it('extends the press area to a 44 point touch target', () => {
      render(Component({onPress: jest.fn()}));

      expect(screen.getByTestId('chip-press').props.hitSlop).toEqual({
        top: 6,
        bottom: 6,
      });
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
