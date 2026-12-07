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
  | 'primary'
  | 'secondary'
  | 'success'
  | 'danger'
  | 'warning'
  | 'info'
  | 'light';
export type ButtonSizeType = 'small' | 'medium' | 'large' | number;

export type ButtonProps = {
  testID?: string;
  type?: ButtonType;
  color?: ButtonColorType;
  size?: ButtonSizeType;
  disabled?: boolean;
  loading?: boolean;
  loadingColor?: string;
  loadingElement?: ReactElement;
  text?: string | ReactElement;
  /** Maximum lines for a string label. Defaults to 1; `0` lets a long label wrap without a limit. */
  numberOfLines?: number;
  borderRadius?: number;
  startElement?: ReactElement;
  endElement?: ReactElement;
  style?: StyleProp<Omit<ViewStyle, 'borderRadius' | 'padding'>>;
  styles?: Styles;
  onPress?: TouchableHighlightProps['onPress'];
  activeOpacity?: TouchableHighlightProps['activeOpacity'];
  touchableHighlightProps?: Omit<
    TouchableHighlightProps,
    'onPress' | 'activeOpacity' | 'style'
  >;
  hitSlop?: null | Insets | number | undefined;
  hapticFeedback?: Haptics.ImpactFeedbackStyle;
  accessibilityLabel?: string;
};

/**
 * @deprecated Use `ButtonProps`. The bare name says nothing where it is
 * imported; it goes away in 2.0.
 */
export type Props = ButtonProps;

type Styles = {
  container?: StyleProp<ViewStyle>;
  content?: StyleProp<ViewStyle>;
  loading?: StyleProp<ViewStyle>;
  text?: StyleProp<TextStyle>;
  disabled?: StyleProp<ViewStyle>;
  disabledText?: StyleProp<TextStyle>;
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

  const textColor = isDisabled
    ? theme.button.disabled.text
    : type === 'solid'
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
      wraps && wrapStyles.content,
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
      wraps && wrapStyles.text,
      styles?.text,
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

export function Button({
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
        Haptics.impactAsync(hapticFeedback);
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
        hitSlop={hitSlop ?? undefined}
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

// Export memoized component for better performance
export default React.memo(Button) as typeof Button;
