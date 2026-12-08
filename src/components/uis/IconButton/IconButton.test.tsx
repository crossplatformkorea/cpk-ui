jest.mock('react-native/Libraries/Utilities/Platform', () => {
  const platform = {
    OS: 'web',
    select: (options: Record<string, unknown>) =>
      options.web ?? options.default,
  };

  return {...platform, default: platform};
});

import React, {type ReactElement} from 'react';
import type {RenderAPI} from '@testing-library/react-native';
import {StyleSheet} from 'react-native';
import {fireEvent, render} from '@testing-library/react-native';

import {createComponent, renderedContent} from '../../../../test/testUtils';
import type {IconButtonProps} from './IconButton';
import {IconButton} from './IconButton';
import {Icon} from '../Icon/Icon';
import {dark, light} from '../../../utils/colors';
import {onSurfaceColor} from '../../../utils/theme';

let testingLib: RenderAPI;

const Component = (props?: IconButtonProps): ReactElement =>
  createComponent(<IconButton {...props} />);

describe('[IconButton]', () => {
  it('should render without crashing', () => {
    testingLib = render(Component());

    const json = testingLib.toJSON();

    expect(renderedContent(json)).toBeTruthy();
  });

  it('should render `outlined` button', () => {
    testingLib = render(
      Component({
        type: 'outlined',
      }),
    );

    const json = testingLib.toJSON();

    expect(renderedContent(json)).toBeTruthy();
  });

  it('applies and removes hover styles from pointer events', () => {
    testingLib = render(
      Component({
        icon: 'Plus',
        testID: 'hover-icon-button',
      }),
    );

    const button = testingLib.getByTestId('hover-icon-button');
    const container = testingLib.getByTestId('button-container');

    fireEvent(button, 'pointerEnter');
    expect(container).toHaveStyle({shadowOpacity: 0.24});

    fireEvent(button, 'pointerLeave');
    expect(container).not.toHaveStyle({shadowOpacity: 0.24});
  });

  describe('loading', () => {
    it('should render `loading` button', () => {
      testingLib = render(
        Component({
          loading: true,
        }),
      );

      const json = testingLib.toJSON();

      expect(renderedContent(json)).toBeTruthy();
    });

    it('should render `disabled` button', () => {
      testingLib = render(
        Component({
          loading: true,
          disabled: true,
        }),
      );

      const json = testingLib.toJSON();

      expect(renderedContent(json)).toBeTruthy();
    });
  });

  describe('size', () => {
    it('should renders large size', () => {
      testingLib = render(
        Component({
          size: 'large',
        }),
      );

      const json = testingLib.toJSON();

      expect(renderedContent(json)).toBeTruthy();
    });

    it('should renders small size', () => {
      testingLib = render(
        Component({
          size: 'small',
        }),
      );

      const json = testingLib.toJSON();

      expect(renderedContent(json)).toBeTruthy();
    });
  });

  describe('type', () => {
    it('should render color==="info"', () => {
      testingLib = render(
        Component({
          color: 'info',
        }),
      );

      const json = testingLib.toJSON();

      expect(renderedContent(json)).toBeTruthy();
    });

    it('should renders primary color', () => {
      testingLib = render(
        Component({
          color: 'primary',
        }),
      );

      const json = testingLib.toJSON();

      expect(renderedContent(json)).toBeTruthy();
    });

    it('should renders secondary color', () => {
      testingLib = render(
        Component({
          color: 'secondary',
        }),
      );

      const json = testingLib.toJSON();

      expect(renderedContent(json)).toBeTruthy();
    });

    it('should renders danger color', () => {
      testingLib = render(
        Component({
          color: 'danger',
        }),
      );

      const json = testingLib.toJSON();

      expect(renderedContent(json)).toBeTruthy();
    });

    it('should renders warning color', () => {
      testingLib = render(
        Component({
          color: 'warning',
        }),
      );

      const json = testingLib.toJSON();

      expect(renderedContent(json)).toBeTruthy();
    });
  });

  it('should render `disabled` button', () => {
    testingLib = render(
      Component({
        disabled: true,
      }),
    );

    const json = testingLib.toJSON();

    expect(renderedContent(json)).toBeTruthy();
  });

  describe('disabled look', () => {
    const iconColor = (): unknown =>
      testingLib.UNSAFE_getByType(Icon).props.color;

    it.each(['solid', 'outlined', 'text'] as const)(
      'draws the icon of a disabled %s button in the disabled text color',
      (type) => {
        testingLib = render(Component({disabled: true, icon: 'Plus', type}));

        expect(iconColor()).toBe(light.button.disabled.text);
      },
    );

    it('keeps a disabled text button transparent', () => {
      testingLib = render(Component({disabled: true, type: 'text'}));

      expect(testingLib.getByTestId('button-container')).toHaveStyle({
        backgroundColor: 'transparent',
      });
    });

    it.each(['solid', 'outlined'] as const)(
      'gives a disabled %s button the disabled fill and border',
      (type) => {
        testingLib = render(Component({disabled: true, type}));

        expect(testingLib.getByTestId('button-container')).toHaveStyle({
          backgroundColor: light.button.disabled.bg,
          borderColor: light.bg.disabled,
        });
      },
    );

    it('lets styles.disabled replace the disabled fill', () => {
      testingLib = render(
        Component({
          disabled: true,
          styles: {disabled: {backgroundColor: 'yellow'}},
        }),
      );

      expect(testingLib.getByTestId('button-container')).toHaveStyle({
        backgroundColor: 'yellow',
      });
    });

    it('keeps the page color under the spinner of a loading outlined button', () => {
      testingLib = render(Component({loading: true, type: 'outlined'}));

      expect(testingLib.getByTestId('loading-view')).toHaveStyle({
        backgroundColor: light.bg.basic,
        borderColor: light.bg.disabled,
      });
    });
  });

  describe('icon color', () => {
    const iconColor = (): unknown =>
      testingLib.UNSAFE_getByType(Icon).props.color;

    it.each(['outlined', 'text'] as const)(
      'draws the icon of a %s button in the color',
      (type) => {
        testingLib = render(Component({color: 'danger', icon: 'Trash', type}));

        expect(iconColor()).toBe(light.button.danger.bg);
      },
    );

    it('outlines the button in the same color as its icon', () => {
      testingLib = render(
        Component({color: 'danger', icon: 'Trash', type: 'outlined'}),
      );

      expect(testingLib.getByTestId('button-container')).toHaveStyle({
        borderColor: light.button.danger.bg,
      });
    });

    it('falls back to the role color when the fill is too pale for the page', () => {
      testingLib = render(
        Component({color: 'success', icon: 'Check', type: 'text'}),
      );

      expect(onSurfaceColor(light, 'success')).toBe(light.role.success);
      expect(iconColor()).toBe(light.role.success);
    });

    it('keeps the text color of the fill on a solid button', () => {
      testingLib = render(Component({color: 'danger', icon: 'Trash'}));

      expect(iconColor()).toBe(light.button.danger.text);
    });

    it.each(['outlined', 'text'] as const)(
      'keeps a light %s button readable in both themes',
      (type) => {
        testingLib = render(Component({color: 'light', icon: 'Plus', type}));
        expect(iconColor()).toBe(light.button.light.text);

        testingLib = render(
          createComponent(
            <IconButton color="light" icon="Plus" type={type} />,
            'dark',
          ),
        );
        expect(iconColor()).toBe(dark.button.light.text);
      },
    );
  });

  describe('touch target', () => {
    const hitSlop = (): unknown =>
      testingLib.getByTestId('icon-button').props.hitSlop;
    // The overhang is hidden from assistive technology.
    const overhang = (): ReturnType<RenderAPI['queryByTestId']> =>
      testingLib.queryByTestId('touch-target-overhang', {
        includeHiddenElements: true,
      });

    it('brings a small button to 44 points', () => {
      testingLib = render(Component({size: 'small', testID: 'icon-button'}));

      expect(hitSlop()).toEqual({top: 2, bottom: 2, left: 2, right: 2});
      expect(StyleSheet.flatten(overhang()?.props.style)).toMatchObject({
        top: -2,
        bottom: -2,
        start: -2,
        end: -2,
      });
    });

    it('counts the border of an outlined button', () => {
      testingLib = render(
        Component({size: 'small', testID: 'icon-button', type: 'outlined'}),
      );

      // 42 points across with the border: 1 more on each side. The web
      // overhang starts inside the border, so it still reaches 2 past it.
      expect(hitSlop()).toEqual({top: 1, bottom: 1, left: 1, right: 1});
      expect(StyleSheet.flatten(overhang()?.props.style)).toMatchObject({
        top: -2,
        bottom: -2,
        start: -2,
        end: -2,
      });
    });

    it.each(['medium', 'large'] as const)(
      'adds nothing to a %s button',
      (size) => {
        testingLib = render(Component({size, testID: 'icon-button'}));

        expect(hitSlop()).toBeUndefined();
        expect(overhang()).toBeNull();
      },
    );

    it('counts a padding set in styles.container', () => {
      testingLib = render(
        Component({
          size: 'medium',
          styles: {container: {padding: 4}},
          testID: 'icon-button',
        }),
      );

      // 24 points of icon and 4 of padding on each side: 32 across.
      expect(hitSlop()).toEqual({top: 6, bottom: 6, left: 6, right: 6});
    });

    it('assumes the default padding when the given one is not in points', () => {
      testingLib = render(
        Component({
          size: 'small',
          styles: {container: {padding: '10%'}},
          testID: 'icon-button',
        }),
      );

      expect(hitSlop()).toEqual({top: 2, bottom: 2, left: 2, right: 2});
    });

    it('keeps the touch target while loading', () => {
      testingLib = render(
        Component({loading: true, size: 'small', testID: 'icon-button'}),
      );

      expect(hitSlop()).toEqual({top: 2, bottom: 2, left: 2, right: 2});
      expect(overhang()).toBeTruthy();
    });

    it('lets a hitSlop in touchableHighlightProps win', () => {
      testingLib = render(
        Component({
          size: 'small',
          testID: 'icon-button',
          touchableHighlightProps: {hitSlop: 20},
        }),
      );

      expect(hitSlop()).toBe(20);
    });
  });

  describe('accessibility', () => {
    it('should have accessibilityRole="button"', () => {
      testingLib = render(
        Component({
          testID: 'a11y-icon-button',
          icon: 'Plus',
        }),
      );

      const button = testingLib.getByTestId('a11y-icon-button');
      expect(button.props.accessibilityRole).toBe('button');
    });

    it('should use icon name as default accessibilityLabel', () => {
      testingLib = render(
        Component({
          testID: 'a11y-icon-button',
          icon: 'Plus',
        }),
      );

      const button = testingLib.getByTestId('a11y-icon-button');
      expect(button.props.accessibilityLabel).toBe('Plus');
    });

    it('should use custom accessibilityLabel when provided', () => {
      testingLib = render(
        Component({
          testID: 'a11y-icon-button',
          icon: 'Plus',
          accessibilityLabel: 'Add new item',
        }),
      );

      const button = testingLib.getByTestId('a11y-icon-button');
      expect(button.props.accessibilityLabel).toBe('Add new item');
    });

    it('should expose busy and disabled states while loading', () => {
      testingLib = render(
        Component({
          icon: 'Plus',
          loading: true,
          testID: 'a11y-icon-button',
        }),
      );

      const button = testingLib.getByTestId('a11y-icon-button');
      expect(button.props.accessibilityState).toEqual(
        expect.objectContaining({busy: true, disabled: true}),
      );
    });
  });
});
