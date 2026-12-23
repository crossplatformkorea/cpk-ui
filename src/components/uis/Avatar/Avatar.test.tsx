import React, {type ReactElement} from 'react';
import {StyleSheet, Text} from 'react-native';
import {fireEvent, render, screen} from '@testing-library/react-native';

import {createComponent} from '../../../../test/testUtils';
import {light} from '../../../utils/colors';
import {Icon} from '../Icon/Icon';
import {Avatar, type AvatarProps} from './Avatar';
import {getInitials} from './utils';

const photo = {uri: 'https://example.com/ada.png'};
const otherPhoto = {uri: 'https://example.com/grace.png'};

const Component = (props?: AvatarProps): ReactElement =>
  createComponent(<Avatar {...props} />);

const containerStyle = (): Record<string, unknown> =>
  StyleSheet.flatten(screen.getByTestId('avatar').props.style);

// The initials are hidden from assistive technology when the avatar has a
// label, which already names the person in full.
const initials = (): ReturnType<typeof screen.queryByTestId> =>
  screen.queryByTestId('avatar-initials', {includeHiddenElements: true});

describe('[Avatar]', () => {
  describe('getInitials', () => {
    it.each([
      ['Ada Lovelace', 'AL'],
      ['ada', 'A'],
      ['  Grace   Brewster  Hopper ', 'GH'],
      ['효찬', '효'],
      ['김 효찬', '김효'],
      ['😀 smile', '😀S'],
      ['', ''],
      ['   ', ''],
      [undefined, ''],
    ])('%p gives %p', (name, initials) => {
      expect(getInitials(name)).toBe(initials);
    });
  });

  describe('content', () => {
    it('shows the image when a source is given', () => {
      render(Component({source: photo, name: 'Ada Lovelace'}));

      expect(screen.getByTestId('avatar-image').props.source).toBe(photo);
      expect(initials()).toBeNull();
    });

    it('falls back to initials when the image fails to load', () => {
      render(Component({source: photo, name: 'Ada Lovelace'}));

      fireEvent(screen.getByTestId('avatar-image'), 'error');

      expect(screen.queryByTestId('avatar-image')).toBeNull();
      expect(initials()).toHaveTextContent('AL');
    });

    it('tries again when the source changes after a failure', () => {
      render(Component({source: photo, name: 'Ada Lovelace'}));
      fireEvent(screen.getByTestId('avatar-image'), 'error');

      screen.rerender(Component({source: otherPhoto, name: 'Ada Lovelace'}));

      expect(screen.getByTestId('avatar-image').props.source).toBe(otherPhoto);
    });

    it('keeps the initials when the same source is written inline again', () => {
      const inline = (uri: string): ReactElement =>
        Component({source: {uri}, name: 'Ada Lovelace'});

      render(inline('https://example.com/gone.png'));
      fireEvent(screen.getByTestId('avatar-image'), 'error');
      // The parent renders again, with a new object for the same image.
      screen.rerender(inline('https://example.com/gone.png'));

      expect(screen.queryByTestId('avatar-image')).toBeNull();

      screen.rerender(inline('https://example.com/new.png'));

      expect(screen.getByTestId('avatar-image')).toBeTruthy();

      // The first image may load by now.
      screen.rerender(inline('https://example.com/gone.png'));

      expect(screen.getByTestId('avatar-image')).toBeTruthy();
    });

    it('shows initials when there is no source', () => {
      render(Component({name: 'Grace Hopper'}));

      expect(initials()).toHaveTextContent('GH');
    });

    it('keeps the initials inside the frame when the system text is larger', () => {
      // The frame has a size in points, and the text is a share of it.
      render(Component({name: 'Grace Hopper'}));

      expect(initials()?.props.allowFontScaling).toBe(false);
    });

    it('prefers a custom fallback over the initials', () => {
      render(Component({name: 'Grace Hopper', fallback: <Text>custom</Text>}));

      expect(screen.getByText('custom')).toBeTruthy();
      expect(initials()).toBeNull();
    });

    it('shows an icon when there is neither an image nor a name', () => {
      render(Component());

      expect(screen.UNSAFE_getByType(Icon).props.name).toBe('User');
      expect(initials()).toBeNull();
    });
  });

  describe('size and shape', () => {
    it.each([
      ['small', 32],
      ['medium', 40],
      ['large', 56],
      [72, 72],
    ] as const)('size %p is %i points', (size, points) => {
      render(Component({size}));

      expect(containerStyle()).toMatchObject({width: points, height: points});
    });

    it('is a circle by default and can be rounded', () => {
      render(Component({size: 40}));
      expect(containerStyle().borderRadius).toBe(20);

      screen.rerender(Component({size: 40, shape: 'rounded'}));
      expect(containerStyle().borderRadius).toBe(10);
    });

    it('uses the theme surface and lets styles override it', () => {
      render(Component());
      expect(containerStyle().backgroundColor).toBe(light.bg.paper);

      screen.rerender(
        Component({styles: {container: {backgroundColor: 'tomato'}}}),
      );
      expect(containerStyle().backgroundColor).toBe('tomato');
    });
  });

  describe('accessibility', () => {
    it('is an image named after the person', () => {
      render(Component({name: 'Ada Lovelace'}));

      const avatar = screen.getByTestId('avatar');

      expect(avatar.props.accessible).toBe(true);
      expect(avatar.props.accessibilityRole).toBe('image');
      expect(avatar.props.accessibilityLabel).toBe('Ada Lovelace');
    });

    it('prefers an explicit accessibility label', () => {
      render(Component({name: 'Ada', accessibilityLabel: 'Your profile'}));

      expect(screen.getByTestId('avatar').props.accessibilityLabel).toBe(
        'Your profile',
      );
    });

    it('reads the label instead of the initials', () => {
      render(Component({name: 'Ada Lovelace'}));

      expect(initials()?.props['aria-hidden']).toBe(true);
      expect(screen.queryByTestId('avatar-initials')).toBeNull();
    });

    it('is hidden from assistive technology without a label', () => {
      render(Component());

      const avatar = screen.getByTestId('avatar');

      expect(avatar.props.accessible).toBe(false);
      expect(avatar.props.accessibilityRole).toBeUndefined();
    });

    it('is a button when it can be pressed', () => {
      const onPress = jest.fn();

      render(Component({name: 'Ada Lovelace', onPress}));
      fireEvent.press(screen.getByRole('button', {name: 'Ada Lovelace'}));

      expect(onPress).toHaveBeenCalledTimes(1);
    });
  });

  describe('pressable', () => {
    const onPress = jest.fn();
    const frameStyle = (): Record<string, unknown> =>
      StyleSheet.flatten(screen.getByTestId('avatar-frame').props.style);
    const overhangStyle = (): Record<string, unknown> | undefined => {
      const overhang = screen.queryByTestId('touch-target-overhang', {
        includeHiddenElements: true,
      });

      return overhang ? StyleSheet.flatten(overhang.props.style) : undefined;
    };

    beforeEach(() => onPress.mockClear());

    it('lays a button over a frame that does not clip, on every platform', () => {
      render(Component({name: 'Ada Lovelace', onPress, shape: 'rounded'}));
      fireEvent.press(screen.getByTestId('avatar'));

      expect(onPress).toHaveBeenCalledTimes(1);
      expect(frameStyle()).toMatchObject({
        width: 40,
        height: 40,
        borderRadius: 10,
        backgroundColor: light.bg.paper,
        // The touch target reaches past the edge of the frame.
        overflow: 'visible',
      });
      expect(
        screen.getByTestId('avatar-initials', {includeHiddenElements: true}),
      ).toHaveTextContent('AL');
    });

    it('dims while it is pressed', () => {
      render(Component({name: 'Ada Lovelace', onPress}));

      expect(frameStyle().opacity).toBeUndefined();

      fireEvent(screen.getByTestId('avatar'), 'pressIn');
      expect(frameStyle().opacity).toBe(0.6);

      fireEvent(screen.getByTestId('avatar'), 'pressOut');
      expect(frameStyle().opacity).toBeUndefined();
    });

    it.each([
      ['small', -6],
      ['medium', -2],
    ] as const)('takes touches on 44 points at %s', (size, edge) => {
      render(Component({name: 'Ada Lovelace', onPress, size}));

      // An overhang inside the button, which a tight parent cannot cut off
      // the way it cuts off a hit slop.
      expect(overhangStyle()).toMatchObject({
        top: edge,
        bottom: edge,
        start: edge,
        end: edge,
      });
    });

    it('adds nothing to an avatar that is large enough', () => {
      render(Component({name: 'Ada Lovelace', onPress, size: 'large'}));

      expect(overhangStyle()).toBeUndefined();
    });

    it('measures the target from a width and height set in style', () => {
      render(
        Component({
          name: 'Ada Lovelace',
          onPress,
          size: 'large',
          style: {width: 32, height: 32},
        }),
      );

      // Drawn 32 by 32, whatever the preset says.
      expect(frameStyle()).toMatchObject({width: 32, height: 32});
      expect(overhangStyle()).toMatchObject({
        top: -6,
        bottom: -6,
        start: -6,
        end: -6,
      });
    });

    it('measures each side by itself, and styles.container last', () => {
      render(
        Component({
          name: 'Ada Lovelace',
          onPress,
          size: 'small',
          style: {width: 20},
          styles: {container: {width: 60}},
        }),
      );

      // 60 wide is enough; the preset's 32 points of height is not.
      expect(overhangStyle()).toMatchObject({
        top: -6,
        bottom: -6,
        start: -0,
        end: -0,
      });
    });

    it.each([
      [
        {width: '100%', height: 48},
        {top: -0, bottom: -0, start: -6, end: -6},
      ],
      [
        {width: 48, height: '100%'},
        {top: -6, bottom: -6, start: -0, end: -0},
      ],
    ] as const)(
      'keeps the preset for a side that style gives as a percentage: %p',
      (style, edges) => {
        render(
          Component({name: 'Ada Lovelace', onPress, size: 'small', style}),
        );

        expect(overhangStyle()).toMatchObject(edges);
      },
    );

    it('adds nothing to a small preset that style makes large enough', () => {
      render(
        Component({
          name: 'Ada Lovelace',
          onPress,
          size: 'small',
          style: {width: 48, height: 48},
        }),
      );

      expect(overhangStyle()).toBeUndefined();
    });
  });
});
