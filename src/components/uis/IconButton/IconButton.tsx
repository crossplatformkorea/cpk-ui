import React, {useCallback, useMemo, useState, type ReactElement} from 'react';
import type {
  GestureResponderEvent,
  LayoutChangeEvent,
  StyleProp,
  TouchableHighlightProps,
  ViewStyle,
} from 'react-native';
import {Platform, StyleSheet, TouchableHighlight, View} from 'react-native';
import {css} from 'kstyled';

import type {IconName} from '../Icon/Icon';
import {Icon} from '../Icon/Icon';
import {LoadingIndicator} from '../LoadingIndicator/LoadingIndicator';
import {type CpkTheme, onSurfaceColor} from '../../../utils/theme';
import {useTheme} from '../../../providers/ThemeProvider';
import * as Haptics from 'expo-haptics';
import {useHoverState} from '../../../hooks/useHoverState';
import {CustomPressable} from '../CustomPressable/CustomPressable';
import {
  MIN_TOUCH_TARGET,
  touchTargetSlop,
  TouchTargetOverhang,
} from '../../../utils/touchTarget';

type Styles = {
  /** The round surface with the fill, the border and the padding. */
  container?: StyleProp<ViewStyle>;
  /** The default icon. It does not reach an `iconElement`. */
  icon?: StyleProp<ViewStyle>;
  /**
   * Added to the surface while `disabled` is on, after the disabled fill and
   * border of a solid or outlined button. It is not added by `loading` alone.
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

  const backgroundColor =
    type === 'solid'
      ? isDisabled
        ? theme.button.disabled.bg
        : theme.button[color].bg
      : type === 'outlined'
        ? theme.bg.basic
        : 'transparent';

  const borderColor =
    type === 'outlined'
      ? isDisabled
        ? theme.bg.disabled
        : onSurfaceColor(theme, color)
      : backgroundColor;

  // The `light` fill is too pale to draw with on the page in either theme,
  // so its icon keeps the text color of the fill.
  const iconColor = isDisabled
    ? theme.button.disabled.text
    : type === 'solid' || color === 'light'
      ? theme.button[color].text
      : onSurfaceColor(theme, color);

  return {
    backgroundColor,
    borderColor,
    borderWidth: type === 'outlined' ? 1 : 0,
    iconColor,
    // A text button has no surface to gray.
    disabledBackgroundColor:
      type === 'text' ? 'transparent' : theme.button.disabled.bg,
    disabledBorderColor: theme.bg.disabled,
  };
};

// The space between the icon and the edge of the button, on every side: the
// `padding` of the container style below, unless `styles.container` sets one.
const DEFAULT_PADDING = 12;
// How far the Android pressable reaches above and below without a hit slop.
const ANDROID_DEFAULT_REACH = 4;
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
   * The theme color of the fill of a solid button, of the border and the
   * icon of an outlined one, and of the icon of a text one. A fill too pale
   * to see on the page, such as the light theme's success green, gives way
   * to the `role` color of the same name there. With `light` the icon of an
   * outlined or text button takes the text color of that fill.
   */
  color?: ButtonColorType;
  /**
   * The size of the icon: `small` 16, `medium` 24, `large` 32, or a number
   * of points. The padding around it stays at 12 points on every side,
   * unless `styles.container` sets a `padding`. A button under 44 points
   * across takes touches on 44 points where the views around it leave that
   * much room.
   */
  size?: ButtonSizeType | number;
  /**
   * Stops presses and draws the icon in the disabled text color. A solid
   * button turns the disabled gray, an outlined one grays its fill and its
   * border, and a text button stays transparent.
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
   * `accessibilityLabel`. The touch target is measured from the surface the
   * element draws, not from `size`.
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
   * Android the button's own values win. A `hitSlop` given here, anything
   * but `undefined`, replaces the button's own touch target on every
   * platform: the button then reaches no further than that slop. As with
   * any `hitSlop`, a parent view that wraps the button tightly cuts it off.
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

function IconButtonContainer({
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
  // What a custom element draws is known only once it is laid out.
  const [measured, setMeasured] = useState<{width: number; height: number}>();
  const customIcon = !!iconElement;

  // The default icon has a known size, and a later element must not start
  // from the size of an earlier one.
  if (!customIcon && measured) setMeasured(undefined);

  const onSurfaceLayout = useCallback((event: LayoutChangeEvent): void => {
    const {width, height} = event.nativeEvent.layout;

    setMeasured((previous) =>
      previous?.width === width && previous.height === height
        ? previous
        : {width, height},
    );
  }, []);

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

  const padding = StyleSheet.flatten(compositeStyles.container)?.padding;
  const border = buttonStylesConfig.borderWidth * 2;
  // The size of the surface with the default icon, and with a custom
  // element until its first layout.
  const side =
    iconSize +
    (typeof padding === 'number' ? padding : DEFAULT_PADDING) * 2 +
    border;
  const surface = (customIcon ? measured : undefined) ?? {
    width: side,
    height: side,
  };
  // A hit slop from the caller replaces the whole target: nothing of the
  // button's own may reach further than it.
  const callerSlop = touchableHighlightProps?.hitSlop;
  const targetSlop =
    callerSlop === undefined ? touchTargetSlop(surface) : undefined;
  const onLayout = customIcon ? onSurfaceLayout : undefined;

  if (Platform.OS === 'android') {
    // The pressable clips its ripple, so nothing inside it can overhang it,
    // and a hit slop stops at the bounds of the parent. This view is the
    // parent: it is as large as the target and overflows the outer view by
    // the same amount, so the slop has room where the caller's layout has
    // none.
    const vertical = targetSlop?.top ?? 0;
    const horizontal = targetSlop?.left ?? 0;

    return (
      <View style={containerStyles}>
        <View
          style={{
            marginVertical: -vertical,
            marginHorizontal: -horizontal,
            paddingVertical: vertical,
            paddingHorizontal: horizontal,
          }}
          testID="touch-target"
        >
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
            // The pressable's default reach already brings the named sizes to
            // 44 points. Only a smaller button needs a slop of its own.
            hitSlop={
              callerSlop !== undefined
                ? callerSlop
                : Math.min(surface.width, surface.height) <
                    MIN_TOUCH_TARGET - ANDROID_DEFAULT_REACH * 2
                  ? targetSlop
                  : undefined
            }
            onPress={handlePress}
            style={{borderRadius: 99}}
            testID={testID}
          >
            <View
              collapsable={false}
              onLayout={onLayout}
              style={innerContainerStyles}
              testID={loading ? 'loading-view' : 'button-container'}
            >
              {loading ? LoadingView : IconView}
            </View>
          </CustomPressable>
        </View>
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
        // After the caller's props: a `hitSlop` of undefined there keeps the
        // button's own.
        hitSlop={callerSlop === undefined ? targetSlop : callerSlop}
        accessibilityState={{
          ...touchableHighlightProps?.accessibilityState,
          busy: loading,
          disabled: !!disabled || loading,
        }}
        {...hoverProps}
      >
        <View
          onLayout={onLayout}
          style={innerContainerStyles}
          testID={loading ? 'loading-view' : 'button-container'}
        >
          {loading ? LoadingView : IconView}
          {/* It starts inside the border, so it is measured from there. */}
          {callerSlop === undefined ? (
            <TouchTargetOverhang
              height={surface.height - border}
              width={surface.width - border}
            />
          ) : null}
        </View>
      </TouchableHighlight>
    </View>
  );
}

IconButtonContainer.displayName = 'IconButton';

// Export memoized component for better performance
export const IconButton = React.memo(
  IconButtonContainer,
) as typeof IconButtonContainer;

export default IconButton;
