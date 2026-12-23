import React, {
  forwardRef,
  useContext,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  useCallback,
  useMemo,
  type ReactElement,
} from 'react';
import type {StyleProp, TextStyle, ViewStyle} from 'react-native';
import {Animated, Platform, StyleSheet, View} from 'react-native';
import {SafeAreaInsetsContext} from 'react-native-safe-area-context';
import {styled, css} from 'kstyled';

import {SnackbarTimer} from './const';
import {Button, type ButtonColorType} from '../../uis/Button/Button';
import {useTheme} from '../../../providers/ThemeProvider';
import {useReduceMotion} from '../../../hooks/useReduceMotion';
import {Icon} from '../../uis/Icon/Icon';
import {Typography} from '../../uis/Typography/Typography';

// The type of `timer` names it, so it leaves the package with the component.
export {SnackbarTimer};

export type SnackbarSizeType = 'small' | 'medium' | 'large' | number;

const calculateSpacing = (size: SnackbarSizeType = 'medium'): number => {
  if (typeof size === 'number') return size * 0.75;
  return size === 'small' ? 10 : size === 'large' ? 14 : 12;
};

const Container = styled(View)`
  flex: 1;
  align-self: stretch;

  flex-direction: row;
  justify-content: center;
`;

const SNACKBAR_FADE_MS = 200;

const SnackbarContainer = styled(View)<{
  $color: ButtonColorType;
  $size?: SnackbarSizeType;
}>`
  background-color: ${({theme, $color}) => theme.button[$color].bg};
  border-radius: 8px;
  margin-bottom: 52px;
  margin-left: ${({$size}) => calculateSpacing($size)};
  margin-right: ${({$size}) => calculateSpacing($size)};
  align-self: flex-end;

  flex-direction: row;
  align-items: center;
`;

const ActionContainer = styled(View)`
  margin-right: 4px;
`;

const SnackbarText = styled(Typography.Body2)<{
  $color: ButtonColorType;
  $size?: SnackbarSizeType;
}>`
  color: ${({theme, $color}) => theme.button[$color].text};
  flex: 1;
  padding: ${({$size}) => calculateSpacing($size)};
`;

export type SnackbarProps = {
  /**
   * Style of the transparent, full-window layer that positions the snackbar.
   * Touches pass through that layer to the screen behind.
   */
  style?: StyleProp<ViewStyle>;
};

export type SnackbarStyles = {
  /**
   * The colored surface with the message and the button. It sits 52 points
   * above the bottom safe area; change `marginBottom` to move it.
   */
  container?: StyleProp<ViewStyle>;
  /** The message text. */
  text?: StyleProp<TextStyle>;
  /**
   * The view around the action button, or around the X button when there is
   * no `actionText`.
   */
  actionContainer?: StyleProp<ViewStyle>;
  /** The label of the action button. It does not reach the X icon. */
  actionText?: StyleProp<TextStyle>;
};

export type SnackbarOptions = {
  /**
   * Which button color of the theme fills the surface. The message and the
   * button take that color's text color. Default `primary`.
   */
  color?: ButtonColorType;
  /**
   * Styles for each part: `container`, `text`, `actionContainer` and
   * `actionText`.
   */
  styles?: SnackbarStyles;
  /** The message. It is also the snackbar's name for assistive technology. */
  text?: string;
  /**
   * Shows a text button with this label in place of the X button. Pressing it
   * calls `onActionPress`, then closes the snackbar.
   */
  actionText?: string;
  /**
   * Called when the `actionText` button is pressed, before the snackbar
   * closes: undo the change here. A message it opens with `open()` replaces
   * this one and stays. The X button and the timer do not call it.
   */
  onActionPress?: () => void;
  /**
   * Names the X button for assistive technology. Default "Dismiss
   * notification"; pass it translated in an application that is not in
   * English. The `actionText` button is named by its own text.
   */
  closeAccessibilityLabel?: string;
  /**
   * Milliseconds until the snackbar closes by itself. Default 2000. Give a
   * longer message, or one with an action, more time. With `Infinity` it
   * stays until its button is pressed or `close()` is called.
   */
  timer?: SnackbarTimer | number;
  /**
   * Scales the message text, the X icon, the padding and the side margins.
   * The text is 12, 14 or 16 points for `small`, `medium` and `large`; a
   * number is the font size in points. Default `medium`.
   */
  size?: SnackbarSizeType;
};

export type SnackbarContext = {
  /**
   * Shows the snackbar with these options and restarts its timer. A snackbar
   * that is already showing is replaced, not stacked. A call without a `text`
   * does nothing.
   */
  open(snackbarOptions: SnackbarOptions): void;
  /**
   * Hides the snackbar now, without waiting for its timer. It keeps its
   * content while it fades out.
   */
  close(): void;
};

/** `setTimeout` runs at once for a longer delay than this, about 25 days. */
const MAX_TIMER_MS = 2 ** 31 - 1;

function Snackbar(
  {style}: SnackbarProps,
  ref: React.Ref<SnackbarContext>,
): ReactElement | null {
  const [options, setOptions] = useState<SnackbarOptions | null>(null);
  const [visible, setVisible] = useState(false);
  // Stays true through the fade-out so the overlay unmounts only once it is transparent.
  const [rendered, setRendered] = useState(false);
  const opacity = useRef(new Animated.Value(0)).current;
  // One timer for each snackbar: a second instance must not cancel this one.
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  // Counts the messages shown, so a press can tell whether the message it
  // belongs to is still the one on screen.
  const generation = useRef(0);
  // React Native's own setting. Reanimated's hook would pull that whole
  // library into every app, because the provider always mounts a snackbar.
  const reducedMotion = useReduceMotion();
  const {theme} = useTheme();
  // The overlay spans the whole window, so the surface keeps clear of the
  // bottom and side insets here; without a provider there are none.
  const insets = useContext(SafeAreaInsetsContext);
  const insetBottom = insets?.bottom ?? 0;
  const insetLeft = insets?.left ?? 0;
  const insetRight = insets?.right ?? 0;

  if (visible && !rendered) setRendered(true);

  useEffect(() => {
    if (!rendered) return;

    const animation = Animated.timing(opacity, {
      toValue: visible ? 1 : 0,
      duration: reducedMotion ? 0 : SNACKBAR_FADE_MS,
      useNativeDriver: Platform.OS !== 'web',
    });

    animation.start(({finished}) => {
      if (finished && !visible) {
        setRendered(false);
        // Only now: the text and the color stay while the surface fades out.
        setOptions(null);
      }
    });

    return () => animation.stop();
  }, [opacity, reducedMotion, rendered, visible]);

  const clearTimer = useCallback(() => {
    clearTimeout(timer.current);
    timer.current = undefined;
  }, []);

  useEffect(() => clearTimer, [clearTimer]);

  // Memoize the close handler
  const handleClose = useCallback(() => {
    clearTimer();
    setVisible(false);
  }, [clearTimer]);

  // Memoize the open handler
  const handleOpen = useCallback(
    (snackbarOptions: SnackbarOptions) => {
      // The type asks for options, but a JavaScript caller may pass none.
      // Without a message there is nothing to show.
      if (!(snackbarOptions as SnackbarOptions | undefined)?.text) return;

      clearTimer();
      generation.current += 1;
      setOptions(snackbarOptions);
      setVisible(true);

      const delay = snackbarOptions.timer ?? SnackbarTimer.SHORT;

      if (delay <= MAX_TIMER_MS) {
        timer.current = setTimeout(handleClose, delay);
      }
    },
    [clearTimer, handleClose],
  );

  useImperativeHandle(
    ref,
    () => ({
      open: handleOpen,
      close: handleClose,
    }),
    [handleOpen, handleClose],
  );

  const {
    text,
    styles,
    actionText,
    onActionPress,
    closeAccessibilityLabel = 'Dismiss notification',
    color = 'primary',
    size = 'medium',
  } = options ?? {};

  // Calculate sizes based on size prop
  const sizeConfig = useMemo(() => {
    if (typeof size === 'number') {
      return {
        fontSize: size,
        iconSize: size,
      };
    }

    switch (size) {
      case 'small':
        return {
          fontSize: 12,
          iconSize: 14,
        };
      case 'large':
        return {
          fontSize: 16,
          iconSize: 18,
        };
      default: // 'medium'
        return {
          fontSize: 14,
          iconSize: 16,
        };
    }
  }, [size]);

  // Memoize shadow styles
  const shadowStyles = useMemo(
    () =>
      Platform.OS !== 'web'
        ? {
            shadowOffset: {width: 0, height: 4},
            shadowColor: theme.text.basic,
          }
        : {},
    [theme.text.basic],
  );

  // Memoize container styles
  const containerStyles = useMemo(
    () => StyleSheet.flatten([shadowStyles, styles?.container]),
    [shadowStyles, styles?.container],
  );

  // Memoize text styles
  const textStyles = useMemo(
    () =>
      StyleSheet.flatten([
        css`
          color: ${theme.button[color].text};
          font-size: ${sizeConfig.fontSize}px;
        `,
        styles?.text,
      ]),
    [theme.button, color, sizeConfig.fontSize, styles?.text],
  );

  // Memoize action text styles
  const actionTextStyles = useMemo(
    () =>
      StyleSheet.flatten([
        css`
          color: ${theme.button[color].text};
        `,
        styles?.actionText,
      ]),
    [theme.button, color, styles?.actionText],
  );

  // Memoize action button handler
  const handleActionPress = useCallback(() => {
    // The button stays mounted while the surface fades out. A second press
    // then must not act again.
    if (!visible) return;

    const pressed = generation.current;

    onActionPress?.();
    // The callback may have opened a new message, such as "Restored". That
    // one stays, with its own timer.
    if (generation.current === pressed) handleClose();
  }, [visible, onActionPress, handleClose]);

  // Only the snackbar surface takes touches; the screen behind stays interactive.
  const overlayStyles = useMemo(
    () => [
      layout.overlay,
      {
        opacity,
        paddingBottom: insetBottom,
        paddingLeft: insetLeft,
        paddingRight: insetRight,
      },
      style,
    ],
    [opacity, insetBottom, insetLeft, insetRight, style],
  );

  const SnackbarContent = useMemo(
    () => (
      <Container style={layout.passThrough} testID="snackbar-row">
        <SnackbarContainer
          $color={color}
          $size={size}
          accessibilityLabel={text}
          accessibilityLiveRegion="polite"
          accessibilityRole="alert"
          style={containerStyles}
          testID="snackbar-container"
        >
          <SnackbarText $color={color} $size={size} style={textStyles}>
            {text}
          </SnackbarText>
          <ActionContainer style={styles?.actionContainer}>
            {actionText ? (
              <Button
                accessibilityLabel={actionText}
                onPress={handleActionPress}
                styles={{
                  text: actionTextStyles,
                }}
                text={actionText}
                type="text"
              />
            ) : (
              <Button
                accessibilityLabel={closeAccessibilityLabel}
                onPress={handleClose}
                text={
                  <Icon
                    color={theme.button[color].text}
                    name="X"
                    size={sizeConfig.iconSize}
                  />
                }
                type="text"
              />
            )}
          </ActionContainer>
        </SnackbarContainer>
      </Container>
    ),
    [
      color,
      size,
      containerStyles,
      textStyles,
      text,
      styles?.actionContainer,
      actionText,
      actionTextStyles,
      closeAccessibilityLabel,
      handleActionPress,
      handleClose,
      sizeConfig.iconSize,
      theme.button,
    ],
  );

  // Not a Modal: a native modal window captures every touch on iOS and Android, blocking the screen behind.
  return rendered ? (
    <Animated.View style={overlayStyles} testID="snackbar-overlay">
      {SnackbarContent}
    </Animated.View>
  ) : null;
}

const layout = StyleSheet.create({
  // Spelled out: React Native 0.88 removed StyleSheet's absoluteFillObject, and
  // spreading the missing object left the overlay in the root view's flow,
  // zero pixels tall at the bottom, where Android draws none of its content.
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    pointerEvents: 'box-none',
    zIndex: 1000,
  },
  passThrough: {pointerEvents: 'box-none'},
});

// Export memoized component for better performance
export default React.memo(forwardRef<SnackbarContext, SnackbarProps>(Snackbar));
