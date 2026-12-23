import React, {type ReactElement} from 'react';
import {Dimensions, Platform, StyleSheet, Text} from 'react-native';
import {render, screen} from '@testing-library/react-native';

import {createComponent} from '../../../../test/testUtils';
import {light} from '../../../utils/colors';
import {Badge, type BadgeProps} from './Badge';
import {formatBadgeText} from './utils';

const Component = (props?: BadgeProps): ReactElement =>
  createComponent(<Badge {...props} />);

// jest-expo reports a font scale of 2.
const setFontScale = (fontScale: number): void => {
  jest
    .spyOn(Dimensions, 'get')
    .mockReturnValue({width: 390, height: 844, scale: 2, fontScale});
};

const badgeStyle = (): Record<string, unknown> =>
  StyleSheet.flatten(screen.getByTestId('badge').props.style);

describe('[Badge]', () => {
  beforeEach(() => {
    setFontScale(1);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('with larger system text', () => {
    it.each([
      [1, 'medium', 20],
      // 20 and one more line of 15.6 points.
      [2, 'medium', 35.6],
      [2, 'small', 29],
      // The text stops growing at twice its size, and the badge with it.
      [3, 'medium', 35.6],
    ] as const)('at %f a %s badge is %f tall', (fontScale, size, height) => {
      setFontScale(fontScale);
      render(Component({size, text: 'New'}));

      expect(badgeStyle().height).toBeCloseTo(height);
      expect(badgeStyle().minWidth).toBeCloseTo(height);
      expect(screen.getByText('New').props.maxFontSizeMultiplier).toBe(2);
    });

    it('keeps the size of a dot', () => {
      setFontScale(2);
      render(Component({}));

      expect(badgeStyle().height).toBe(8);
    });
  });

  describe('formatBadgeText', () => {
    it.each([
      [3, 99, '3'],
      [99, 99, '99'],
      [100, 99, '99+'],
      [12, 9, '9+'],
      [0, 99, '0'],
      ['New', 99, 'New'],
      ['', 99, undefined],
      [undefined, 99, undefined],
    ])('%p with max %i gives %p', (text, max, expected) => {
      expect(formatBadgeText(text, max)).toBe(expected);
    });
  });

  describe('content', () => {
    it('shows the text', () => {
      render(Component({text: 'New'}));

      expect(screen.getByTestId('badge')).toHaveTextContent('New');
    });

    it('caps a count above max', () => {
      render(Component({text: 250}));

      expect(screen.getByTestId('badge')).toHaveTextContent('99+');
    });

    it('is a dot without text', () => {
      render(Component());

      expect(screen.getByTestId('badge')).toHaveTextContent('');
      expect(badgeStyle()).toMatchObject({width: 8, height: 8});
    });

    it('hides a zero count unless showZero is set', () => {
      render(Component({text: 0}));
      expect(screen.queryByTestId('badge')).toBeNull();

      screen.rerender(Component({text: 0, showZero: true}));
      expect(screen.getByTestId('badge')).toHaveTextContent('0');
    });
  });

  describe('appearance', () => {
    it.each([
      'primary',
      'secondary',
      'success',
      'danger',
      'warning',
      'info',
      'light',
    ] as const)('solid %s uses the color as its background', (color) => {
      render(Component({text: 1, color}));

      expect(badgeStyle().backgroundColor).toBe(light.button[color].bg);
    });

    it('outlined uses the color meant for the page when the fill is too pale for it', () => {
      render(Component({text: 'Paid', color: 'success', type: 'outlined'}));

      expect(badgeStyle().borderColor).toBe(light.role.success);
      expect(
        StyleSheet.flatten(screen.getByText('Paid').props.style).color,
      ).toBe(light.role.success);
    });

    it('outlined draws the color as a border over the page background', () => {
      render(Component({text: 1, color: 'info', type: 'outlined'}));

      expect(badgeStyle()).toMatchObject({
        borderColor: light.button.info.bg,
        borderWidth: 1,
        backgroundColor: light.bg.basic,
      });
    });

    it('is a pill at least as wide as it is tall', () => {
      render(Component({text: 1}));
      expect(badgeStyle()).toMatchObject({minWidth: 20, height: 20});

      screen.rerender(Component({text: 1, size: 'small'}));
      expect(badgeStyle()).toMatchObject({minWidth: 16, height: 16});
    });
  });

  describe('pinned to children', () => {
    it('renders the children and pins the badge to their corner', () => {
      render(
        Component({text: 3, children: <Text testID="target">Inbox</Text>}),
      );

      expect(screen.getByTestId('target')).toBeTruthy();
      expect(badgeStyle()).toMatchObject({
        position: 'absolute',
        top: -4,
        end: -4,
      });
    });

    it('hangs the badge from a corner without a width, so a narrow target cannot cut the text short', () => {
      render(Component({text: 120, children: <Text testID="target">.</Text>}));

      const corner = screen.getByTestId('badge').parent?.parent;

      expect(screen.getByText('99+')).toBeTruthy();
      expect(StyleSheet.flatten(corner?.props.style)).toMatchObject({
        position: 'absolute',
        top: 0,
        end: 0,
        width: 0,
      });
    });

    it('keeps the children when a zero count hides the badge', () => {
      render(
        Component({text: 0, children: <Text testID="target">Inbox</Text>}),
      );

      expect(screen.getByTestId('target')).toBeTruthy();
      expect(screen.queryByTestId('badge')).toBeNull();
    });

    it('is not pinned on its own', () => {
      render(Component({text: 3}));

      expect(badgeStyle().position).toBeUndefined();
    });
  });

  describe('accessibility', () => {
    it('announces its text', () => {
      render(Component({text: 250}));

      const badge = screen.getByTestId('badge');

      expect(badge.props.accessible).toBe(true);
      expect(badge.props.accessibilityLabel).toBe('99+');
    });

    it('is an image of its meaning on the web, which has no text role', () => {
      render(Component({text: 3}));
      expect(screen.getByTestId('badge').props.accessibilityRole).toBe('text');

      jest.replaceProperty(Platform, 'OS', 'web');
      screen.rerender(Component({text: 3}));

      expect(screen.getByTestId('badge').props.accessibilityRole).toBe('image');
      jest.restoreAllMocks();
    });

    it('prefers an explicit label', () => {
      render(Component({text: 3, accessibilityLabel: '3 unread messages'}));

      expect(screen.getByLabelText('3 unread messages')).toBeTruthy();
    });

    it('does not announce an unlabelled dot', () => {
      render(Component());

      expect(screen.getByTestId('badge').props.accessible).toBe(false);
    });

    it('announces a labelled dot', () => {
      render(Component({accessibilityLabel: 'Online'}));

      expect(screen.getByLabelText('Online')).toBeTruthy();
    });
  });
});
