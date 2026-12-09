import React, {useCallback, useMemo, type ReactElement} from 'react';
import type {
  Insets,
  GestureResponderEvent,
  StyleProp,
  TextStyle,
  TouchableHighlightProps,
  ViewStyle,
} from 'react-native';
import {Platform, StyleSheet, TouchableHighlight, View} from 'react-native';
import {styled, css} from 'kstyled';

import {useTheme} from '../../../providers/ThemeProvider';
import {cloneElemWithDefaultColors} from '../../../utils/guards';
import {onSurfaceColor, type CpkTheme} from '../../../utils/theme';
import {LoadingIndicator} from '../LoadingIndicator/LoadingIndicator';
import {Typography} from '../Typography/Typography';
import {CustomPressable} from '../CustomPressable/CustomPressable';
import * as Haptics from 'expo-haptics';
import {useHoverState} from '../../../hooks/useHoverState';

export type ButtonType = 'text' | 'solid' | 'outlined';
export type ButtonColorType =
  'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'info' | 'light';
export type ButtonSizeType = 'small' | 'medium' | 'large' | number;

export type ButtonProps = {
  /**
   * Identifies the pressable in tests. The view inside it is
   * `button-container`, or `loading-view` while `loading` is on.
   */
  testID?: string;
  /**
   * How much the button stands out. `solid` fills it with `color`, `outlined`
   * draws a border around a page-colored surface, and `text` shows the label
   * alone and hugs it instead of stretching.
   */
  type?: ButtonType;
  /**
   * The theme color of the fill of a solid button, of the border and the
   * label of an outlined one, and of the label of a text one. `light` is too
   * pale to write with, so the label of an outlined or text `light` button
   * takes the text color of the fill.
   */
  color?: ButtonColorType;
  /**
   * The padding around the label. A number gives 0.6 times its value above
   * and below and 1.2 times on each side. A `text` button ignores it.
   */
  size?: ButtonSizeType;
  /**
   * Grays the button and stops presses. A button without `onPress` looks and
   * behaves the same way.
   */
  disabled?: boolean;
  /**
   * Hides the label behind a spinner and stops presses until it is false
   * again. The button keeps its size, so the layout around it does not move.
   */
  loading?: boolean;
  /**
   * Color of the default spinner. Without it the spinner takes the theme's
   * contrast text color on a solid button and the basic text color otherwise.
   */
  loadingColor?: string;
  /** Shown instead of the default spinner while `loading` is on. */
  loadingElement?: ReactElement;
  /**
   * The label. A string is drawn in the button's text style and names the
   * button for assistive technology. An element is rendered as it is, and
   * then the button needs an `accessibilityLabel`.
   */
  text?: string | ReactElement;
  /** Maximum lines for a string label. Defaults to 1; `0` lets a long label wrap without a limit. */
  numberOfLines?: number;
  /**
   * Corner radius of the button and of its press feedback, 4 by default.
   * `style` does not take a radius, and this value replaces one set in
   * `styles.container`.
   */
  borderRadius?: number;
  /**
   * Shown before the label, usually an icon. An `Icon` or a `Text` passed
   * here is drawn in the label's color.
   */
  startElement?: ReactElement;
  /**
   * Shown after the label, usually an icon. An `Icon` or a `Text` passed
   * here is drawn in the label's color.
   */
  endElement?: ReactElement;
  /**
   * Style of the pressable around the button: its width, margin and
   * alignment. Padding and colors belong to `styles.container`.
   */
  style?: StyleProp<Omit<ViewStyle, 'borderRadius' | 'padding'>>;
  /**
   * Styles for each part: `container`, `content`, `loading`, `text`,
   * `disabled`, `disabledText` and `hovered`.
   */
  styles?: Styles;
  /**
   * Called when the user presses the button. Leave it out and the button is
   * disabled.
   */
  onPress?: TouchableHighlightProps['onPress'];
  /**
   * Opacity of the button while it is pressed, on iOS and the web. Android
   * shows a ripple instead and ignores it.
   */
  activeOpacity?: TouchableHighlightProps['activeOpacity'];
  /**
   * Props passed to the pressable. On iOS and the web they are applied last,
   * so they can replace the label, the test id, the hit slop or the
   * `underlayColor`. On Android the button's own values win, and
   * `underlayColor` colors the ripple.
   */
  touchableHighlightProps?: Omit<
    TouchableHighlightProps,
    'onPress' | 'activeOpacity' | 'style'
  >;
  /**
   * How far outside its edges the button still takes a touch, 8 points on
   * every side by default. Pass `0` or `null` for none, when buttons sit
   * close together.
   */
  hitSlop?: null | Insets | number | undefined;
  /**
   * Plays an impact of this strength on every press, after `onPress` runs.
   * Without it the button is silent.
   */
  hapticFeedback?: Haptics.ImpactFeedbackStyle;
  /**
   * Names the button for assistive technology. It defaults to `text` when
   * that is a string; give one when the label is an element or an icon.
   */
  accessibilityLabel?: string;
};

/**
 * @deprecated Use `ButtonProps`. The bare name says nothing where it is
 * imported; it goes away in 2.0.
 */
export type Props = ButtonProps;

type Styles = {
  /** The surface with the fill, the border and the padding. */
  container?: StyleProp<ViewStyle>;
  /** The row that holds `startElement`, the label and `endElement`. */
  content?: StyleProp<ViewStyle>;
  /** The view that centers the spinner over the label while `loading`. */
  loading?: StyleProp<ViewStyle>;
  /** The label, when `text` is a string. */
  text?: StyleProp<TextStyle>;
  /**
   * Added to the surface when the button is disabled or has no `onPress`. It
   * is not added by `loading` alone.
   */
  disabled?: StyleProp<ViewStyle>;
  /**
   * Added to a string label, after `text`, when the button is disabled or
   * has no `onPress`. It is not added by `loading` alone.
   */
  disabledText?: StyleProp<TextStyle>;
  /**
   * Added to the surface while a pointer is over an enabled button on the
   * web, on top of the default shadow.
   */
  hovered?: StyleProp<ViewStyle>;
};

type ButtonContainerStyleProps = {
  $type: ButtonType;
  $size?: ButtonSizeType;
  $outlined?: boolean;
  $disabled?: boolean;
  $loading?: boolean;
};

const ButtonContainer = styled.View<ButtonContainerStyleProps>`
  align-self: stretch;
  flex-direction: row;
  align-items: center;
  justify-content: center;
`;

// Memoize style calculation function
const calculateStyles = ({
  theme,
  type,
  color,
  size,
  loading,
  disabled,
  borderRadius,
  hovered,
  wraps,
  styles,
}: {
  theme: CpkTheme;
  type: ButtonType;
  color: ButtonColorType;
  size: ButtonSizeType;
  loading: boolean;
  disabled: boolean;
  borderRadius: number;
  hovered: boolean;
  wraps: boolean;
  styles?: Styles;
}): Styles => {
  const isDisabled = disabled || loading;
  const padding =
    type === 'text'
      ? '8px 16px'
      : typeof size === 'number'
        ? `${size * 0.6}px ${size * 1.2}px`
        : size === 'large'
          ? '16px 24px'
          : size === 'medium'
            ? '12px 24px'
            : size === 'small'
              ? '8px 16px'
              : '12px 24px';

  const borderWidth = type === 'outlined' ? 1 : 0;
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

  // The `light` fill is too pale to write with on the page in either theme,
  // and has no `role` color to stand in, so its label keeps the text color
  // of the fill.
  const textColor = isDisabled
    ? theme.button.disabled.text
    : type === 'solid' || color === 'light'
      ? theme.button[color].text
      : onSurfaceColor(theme, color);

  return {
    container: [
      css`
        background-color: ${backgroundColor};
        border-top-color: ${borderColor};
        border-bottom-color: ${borderColor};
        border-left-color: ${borderColor};
        border-right-color: ${borderColor};
        border-width: ${borderWidth}px;
        padding: ${padding};
      `,
      styles?.container,
    ],
    content: [
      css`
        flex-direction: row;
        align-items: center;
        opacity: ${loading ? '0' : '1'};
        gap: 8px;
      `,
      wraps
        ? wrapStyles.content
        : Platform.OS === 'web' && oneLineWebStyles.content,
      styles?.content,
    ],
    loading: [
      css`
        position: absolute;
        opacity: ${loading ? '1' : '0'};
      `,
      styles?.loading,
    ],
    text: [
      css`
        color: ${textColor};
      `,
      wraps ? wrapStyles.text : Platform.OS === 'web' && oneLineWebStyles.text,
      styles?.text,
      disabled && styles?.disabledText,
    ],
    hovered: hovered
      ? [
          {
            shadowColor: 'black',
            shadowOpacity: 0.24,
            shadowRadius: 16,
            elevation: 10,
            borderRadius,
          },
          styles?.hovered,
        ]
      : undefined,
    disabled: isDisabled
      ? type === 'text'
        ? styles?.disabled
        : [
            css`
              background-color: ${theme.button.disabled.bg};
              border-top-color: ${theme.bg.disabled};
              border-bottom-color: ${theme.bg.disabled};
              border-left-color: ${theme.bg.disabled};
              border-right-color: ${theme.bg.disabled};
            `,
            styles?.disabled,
          ]
      : undefined,
  };
};

// A wrapping label must shrink inside the button row instead of overflowing it.
const wrapStyles = StyleSheet.create({
  content: {flexShrink: 1},
  text: {flexShrink: 1, textAlign: 'center'},
});

// A one-line label on the web: a browser does not shrink a box below the
// width of its unbroken text, so the label overflowed the button on both
// sides instead of ending in an ellipsis. Native measures the text within the
// button already.
const oneLineWebStyles = StyleSheet.create({
  content: {flexShrink: 1, minWidth: 0},
  text: {flexShrink: 1, minWidth: 0},
});

// Memoize button state hook
const useButtonState = ({
  disabled,
  onPress,
  loading,
}: {
  disabled?: boolean;
  onPress?: TouchableHighlightProps['onPress'];
  loading: boolean;
}): {
  innerDisabled: boolean;
  isLoading: boolean;
} => {
  return useMemo(
    () => ({
      innerDisabled: disabled || !onPress,
      isLoading: loading,
    }),
    [disabled, onPress, loading],
  );
};

function ButtonComponent({
  testID,
  type = 'solid',
  color = 'primary',
  size = 'medium',
  disabled,
  loading = false,
  loadingElement,
  text,
  numberOfLines = 1,
  startElement,
  endElement,
  style,
  styles,
  onPress,
  activeOpacity = 0.8,
  touchableHighlightProps,
  borderRadius = 4,
  loadingColor,
  hitSlop = {top: 8, bottom: 8, left: 8, right: 8},
  hapticFeedback,
  accessibilityLabel,
}: ButtonProps): ReactElement {
  const {hovered, hoverProps} = useHoverState();
  const {theme} = useTheme();

  const {innerDisabled} = useButtonState({disabled, onPress, loading});

  // Memoize styles calculation
  const compositeStyles: Styles = useMemo(
    () =>
      calculateStyles({
        theme,
        type,
        color,
        size,
        loading,
        disabled: innerDisabled,
        borderRadius,
        hovered,
        wraps: numberOfLines !== 1,
        styles,
      }),
    [
      numberOfLines,
      theme,
      type,
      color,
      size,
      loading,
      innerDisabled,
      borderRadius,
      hovered,
      styles,
    ],
  );

  // Memoize loading view
  const LoadingView = useMemo(
    () =>
      loadingElement ?? (
        <LoadingIndicator
          color={
            loadingColor
              ? loadingColor
              : type === 'solid'
                ? theme.text.contrast
                : theme.text.basic
          }
          size="small"
        />
      ),
    [loadingElement, loadingColor, type, theme.text.contrast, theme.text.basic],
  );

  const viewStyle = useMemo(
    () => StyleSheet.flatten(compositeStyles.container) as ViewStyle,
    [compositeStyles.container],
  );
  const textStyle = useMemo(
    () => StyleSheet.flatten(compositeStyles.text) as TextStyle,
    [compositeStyles.text],
  );

  // Memoize child view
  const ChildView = useMemo(
    () => (
      <>
        {cloneElemWithDefaultColors({
          element: startElement,
          backgroundColor: viewStyle?.backgroundColor,
          color: textStyle?.color,
        })}
        {!text || typeof text === 'string' ? (
          // One line by default keeps command labels stable during Android intrinsic remeasurement.
          <Typography.Body2
            numberOfLines={numberOfLines}
            style={compositeStyles.text}
          >
            {text}
          </Typography.Body2>
        ) : (
          text
        )}
        {cloneElemWithDefaultColors({
          element: endElement,
          backgroundColor: viewStyle?.backgroundColor,
          color: textStyle?.color,
        })}
      </>
    ),
    [
      startElement,
      endElement,
      text,
      numberOfLines,
      compositeStyles.text,
      viewStyle?.backgroundColor,
      textStyle?.color,
    ],
  );

  // Memoize container renderer
  const renderContainer = useCallback(
    ({
      children,
      loadingView,
    }: {
      children: ReactElement;
      loadingView: ReactElement;
    }): ReactElement => (
      <ButtonContainer
        collapsable={false}
        $disabled={innerDisabled}
        $size={size}
        style={[
          hovered && !innerDisabled && compositeStyles.hovered,
          compositeStyles.container,
          type === 'text' &&
            css`
              background-color: transparent;
            `,
          innerDisabled && compositeStyles.disabled,
          !!borderRadius && {borderRadius},
        ]}
        testID={loading ? 'loading-view' : 'button-container'}
        $type={type}
      >
        {/* Press/disabled opacity must not reparent the label or spinner in Fabric. */}
        <View collapsable={false} style={compositeStyles.content}>
          {children}
        </View>
        <View collapsable={false} style={compositeStyles.loading}>
          {loading ? loadingView : null}
        </View>
      </ButtonContainer>
    ),
    [
      innerDisabled,
      size,
      compositeStyles.container,
      compositeStyles.hovered,
      compositeStyles.disabled,
      compositeStyles.content,
      compositeStyles.loading,
      hovered,
      borderRadius,
      type,
      loading,
    ],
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

  // Memoize button styles
  const buttonStyles = useMemo(
    () => [
      type === 'text' ? {alignSelf: 'flex-start' as const} : null,
      style,
      css`
        border-radius: ${borderRadius}px;
        overflow: hidden;
      `,
    ],
    [style, borderRadius, type],
  );

  if (Platform.OS === 'android') {
    return (
      <CustomPressable
        {...touchableHighlightProps}
        accessibilityLabel={
          accessibilityLabel ?? (typeof text === 'string' ? text : undefined)
        }
        accessibilityRole="button"
        accessibilityState={{
          ...touchableHighlightProps?.accessibilityState,
          busy: loading,
          disabled: innerDisabled || loading,
        }}
        disabled={innerDisabled || loading}
        // Without a value the pressable falls back to its own default slop.
        hitSlop={hitSlop ?? 0}
        onPress={handlePress}
        style={buttonStyles}
        testID={testID}
        android_ripple={{
          color: touchableHighlightProps?.underlayColor ?? theme.role.underlay,
          foreground: true,
          borderless: false,
        }}
      >
        {renderContainer({children: ChildView, loadingView: LoadingView})}
      </CustomPressable>
    );
  }

  return (
    <TouchableHighlight
      accessibilityLabel={
        accessibilityLabel ?? (typeof text === 'string' ? text : undefined)
      }
      accessibilityRole="button"
      aria-busy={loading}
      aria-disabled={innerDisabled || loading || !onPress}
      activeOpacity={activeOpacity}
      delayPressIn={30}
      disabled={innerDisabled || loading || !onPress}
      hitSlop={hitSlop ?? undefined}
      onPress={handlePress}
      style={buttonStyles}
      testID={testID}
      underlayColor={theme.role.underlay}
      {...touchableHighlightProps}
      accessibilityState={{
        ...touchableHighlightProps?.accessibilityState,
        busy: loading,
        disabled: innerDisabled || loading || !onPress,
      }}
      {...hoverProps}
    >
      {renderContainer({
        children: ChildView,
        loadingView: LoadingView,
      })}
    </TouchableHighlight>
  );
}

ButtonComponent.displayName = 'Button';

// Export memoized component for better performance
export const Button = React.memo(ButtonComponent) as typeof ButtonComponent;

export default Button;
