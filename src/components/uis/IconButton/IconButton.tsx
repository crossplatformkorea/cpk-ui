import React, {useCallback, useMemo, type ReactElement} from 'react';
import type {
  GestureResponderEvent,
  StyleProp,
  TouchableHighlightProps,
  ViewStyle,
} from 'react-native';
import {Platform, TouchableHighlight, View} from 'react-native';
import {css} from 'kstyled';

import type {IconName} from '../Icon/Icon';
import {Icon} from '../Icon/Icon';
import {LoadingIndicator} from '../LoadingIndicator/LoadingIndicator';
import {type CpkTheme, onSurfaceColor} from '../../../utils/theme';
import {useTheme} from '../../../providers/ThemeProvider';
import * as Haptics from 'expo-haptics';
import {useHoverState} from '../../../hooks/useHoverState';
import {CustomPressable} from '../CustomPressable/CustomPressable';

type Styles = {
  /** The round surface with the fill, the border and the padding. */
  container?: StyleProp<ViewStyle>;
  /** The default icon. It does not reach an `iconElement`. */
  icon?: StyleProp<ViewStyle>;
  /**
   * Added to the surface while `disabled` is on. It is not added by
   * `loading` alone.
   */
  disabled?: StyleProp<ViewStyle>;
  /**
   * Added to the surface while a pointer is over an enabled button on the
   * web, on top of the default shadow.
   */
  hovered?: StyleProp<ViewStyle>;
};

type ButtonType = 'text' | 'solid' | 'outlined';

type ButtonColorType =
  'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'info' | 'light';

type ButtonSizeType = 'small' | 'medium' | 'large' | number;

// Memoized styles calculation function
const ButtonStyles = ({
  theme,
  type,
  color,
  loading,
  disabled,
}: {
  theme: CpkTheme;
  type: ButtonType;
  color: ButtonColorType;
  loading?: boolean;
  disabled?: boolean;
}) => {
  const isDisabled = disabled || loading;

  let backgroundColor = 'transparent';
  let borderColor = 'transparent';
  let iconColor = theme.text.basic;

  if (type === 'solid') {
    backgroundColor = isDisabled
      ? theme.button.disabled.bg
      : theme.button[color].bg;
    borderColor = backgroundColor;
  }

  if (type === 'outlined') {
    backgroundColor = isDisabled ? theme.bg.disabled : theme.bg.basic;
    borderColor = isDisabled ? theme.bg.disabled : onSurfaceColor(theme, color);
  }

  if (type === 'solid' || color === 'light') {
    iconColor = theme.button[color].text;
  }

  return {
    backgroundColor,
    borderColor,
    borderWidth: type === 'outlined' ? 1 : 0,
    iconColor,
    disabledBackgroundColor:
      type === 'solid' && !loading ? theme.button.disabled.bg : theme.bg.basic,
    disabledBorderColor: theme.bg.disabled,
    disabledTextColor: theme.button.disabled.text,
  };
};

export type IconButtonProps = {
  /**
   * Identifies the pressable in tests. The view inside it is
   * `button-container`, or `loading-view` while `loading` is on.
   */
  testID?: string;
  /**
   * How much the button stands out. `solid` fills the circle with `color`,
   * `outlined` draws a border around a page-colored circle, and `text` shows
   * the icon alone.
   */
  type?: ButtonType;
  /**
   * The theme color of the fill of a solid button and of the border of an
   * outlined one. The icon of an outlined or text button stays in the basic
   * text color, except with `light`.
   */
  color?: ButtonColorType;
  /**
   * The size of the icon: `small` 16, `medium` 24, `large` 32, or a number
   * of points. The padding around it stays at 12 points on every side.
   */
  size?: ButtonSizeType | number;
  /**
   * Stops presses. A solid button turns the disabled gray and an outlined
   * one grays its border; the icon keeps its color.
   */
  disabled?: boolean;
  /**
   * Replaces the icon with a spinner of the same size and stops presses
   * until it is false again.
   */
  loading?: boolean;
  /** Shown instead of the default spinner while `loading` is on. */
  loadingElement?: ReactElement;
  /**
   * The icon to show, by its name in the icon set. It also names the button
   * for assistive technology when there is no `accessibilityLabel`.
   */
  icon?: IconName;
  /**
   * An element to show instead of `icon`, for an image or a custom glyph.
   * The button does not color or size it, and it needs an
   * `accessibilityLabel`.
   */
  iconElement?: ReactElement;
  /**
   * Style of the view around the button: its margin, alignment and
   * position. Padding and colors belong to `styles.container`.
   */
  style?: StyleProp<Omit<ViewStyle, 'borderRadius' | 'padding'>>;
  /** Styles for each part: `container`, `icon`, `disabled` and `hovered`. */
  styles?: Styles;
  /** Called when the user presses the button. */
  onPress?: TouchableHighlightProps['onPress'];
  /**
   * Opacity of the button while it is pressed, on iOS and the web. Android
   * shows a ripple instead and ignores it.
   */
  activeOpacity?: number;
  /**
   * Props passed to the pressable. On iOS and the web they are applied last,
   * so they can replace the label, the test id or the `underlayColor`. On
   * Android the button's own values win.
   */
  touchableHighlightProps?: Omit<TouchableHighlightProps, 'onPress' | 'style'>;
  /**
   * Plays an impact of this strength on every press, after `onPress` runs.
   * Without it the button is silent.
   */
  hapticFeedback?: Haptics.ImpactFeedbackStyle;
  /**
   * What the button does, for assistive technology: "Search", not
   * "MagnifyingGlass". Without it the button is announced by the name of
   * `icon`.
   */
  accessibilityLabel?: string;
};

export function IconButton({
  testID,
  type = 'solid',
  color = 'primary',
  size = 'medium',
  disabled,
  loading = false,
  loadingElement,
  icon,
  iconElement,
  style,
  styles,
  onPress,
  activeOpacity = 0.95,
  touchableHighlightProps,
  hapticFeedback,
  accessibilityLabel,
}: IconButtonProps): ReactElement {
  const {hovered, hoverProps} = useHoverState();
  const {theme} = useTheme();

  // Memoize button styles
  const buttonStylesConfig = useMemo(
    () =>
      ButtonStyles({
        theme,
        type,
        color,
        loading,
        disabled,
      }),
    [theme, type, color, loading, disabled],
  );

  // Memoize icon size calculation
  const iconSize = useMemo(() => {
    return size === 'large'
      ? 32
      : size === 'medium'
        ? 24
        : size === 'small'
          ? 16
          : size;
  }, [size]);

  // Memoize style strings
  const borderRadiusStr = useMemo(() => '99px', []);
  const borderWidthStr = useMemo(
    () => `${buttonStylesConfig.borderWidth}px`,
    [buttonStylesConfig.borderWidth],
  );

  // Memoize composite styles
  const compositeStyles: Styles = useMemo(
    () => ({
      container: [
        css`
          background-color: ${buttonStylesConfig.backgroundColor};
          border-color: ${buttonStylesConfig.borderColor};
          border-width: ${borderWidthStr};
          padding: 12px;
        `,
        styles?.container,
      ],
      icon: [
        css`
          color: ${buttonStylesConfig.iconColor};
        `,
        styles?.icon,
      ],
      disabled: [
        css`
          background-color: ${buttonStylesConfig.disabledBackgroundColor};
          border-color: ${buttonStylesConfig.disabledBorderColor};
        `,
        styles?.disabled,
      ],
      hovered: [
        {
          shadowColor: theme.text.basic,
          shadowOpacity: 0.24,
          shadowRadius: 16,
          elevation: 10,
        },
        styles?.hovered,
      ],
    }),
    [buttonStylesConfig, borderWidthStr, theme.text.basic, styles],
  );

  // Memoize press handler
  const handlePress = useCallback(
    (e: GestureResponderEvent) => {
      onPress?.(e);
      if (hapticFeedback) {
        // Feedback only: a device without a haptic engine rejects, and the
        // press has already been handled.
        Haptics.impactAsync(hapticFeedback).catch(() => undefined);
      }
    },
    [onPress, hapticFeedback],
  );

  // Memoize loading view
  const LoadingView = useMemo(
    () =>
      loadingElement || (
        <LoadingIndicator
          color={theme.text.disabled}
          size="small"
          style={css`
            justify-content: center;
            align-items: center;
            height: ${iconSize}px;
            width: ${iconSize}px;
          `}
        />
      ),
    [loadingElement, theme.text.disabled, iconSize],
  );

  // Memoize icon view
  const IconView = useMemo(
    () =>
      iconElement || (
        <Icon
          color={buttonStylesConfig.iconColor}
          name={icon || 'QuestBoxFill'}
          size={iconSize}
          style={compositeStyles?.icon}
        />
      ),
    [
      iconElement,
      buttonStylesConfig.iconColor,
      icon,
      iconSize,
      compositeStyles?.icon,
    ],
  );

  // Memoize container styles
  const containerStyles = useMemo(
    () => [
      css`
        flex-direction: row;
        border-radius: ${borderRadiusStr};
      `,
      style,
    ],
    [borderRadiusStr, style],
  );

  // Memoize inner container styles
  const innerContainerStyles = useMemo(
    () => [
      css`
        padding: 4px;
        border-radius: ${borderRadiusStr};
        flex-direction: row;
        justify-content: center;
        align-items: center;
      `,
      compositeStyles.container,
      hovered && !disabled && compositeStyles.hovered,
      disabled && compositeStyles.disabled,
    ],
    [borderRadiusStr, compositeStyles, hovered, disabled],
  );

  if (Platform.OS === 'android') {
    return (
      <View style={containerStyles}>
        <CustomPressable
          {...touchableHighlightProps}
          accessibilityLabel={accessibilityLabel ?? icon}
          accessibilityRole="button"
          accessibilityState={{
            ...touchableHighlightProps?.accessibilityState,
            busy: loading,
            disabled: !!disabled || loading,
          }}
          disabled={disabled || loading}
          onPress={handlePress}
          style={{borderRadius: 99}}
          testID={testID}
        >
          <View
            collapsable={false}
            style={innerContainerStyles}
            testID={loading ? 'loading-view' : 'button-container'}
          >
            {loading ? LoadingView : IconView}
          </View>
        </CustomPressable>
      </View>
    );
  }

  return (
    <View style={containerStyles}>
      <TouchableHighlight
        accessibilityLabel={accessibilityLabel ?? icon}
        accessibilityRole="button"
        aria-busy={loading}
        aria-disabled={!!disabled || loading}
        activeOpacity={activeOpacity}
        delayPressIn={50}
        disabled={disabled || loading}
        onPress={handlePress}
        style={css`
          border-radius: ${borderRadiusStr};
        `}
        testID={testID}
        underlayColor={theme.role.underlay}
        {...touchableHighlightProps}
        accessibilityState={{
          ...touchableHighlightProps?.accessibilityState,
          busy: loading,
          disabled: !!disabled || loading,
        }}
        {...hoverProps}
      >
        <View
          style={innerContainerStyles}
          testID={loading ? 'loading-view' : 'button-container'}
        >
          {loading ? LoadingView : IconView}
        </View>
      </TouchableHighlight>
    </View>
  );
}

// Export memoized component for better performance
export default React.memo(IconButton) as typeof IconButton;
