/**
 * @name BottomSheet
 *
 * A panel that slides up from the bottom of the screen over the current view.
 */
import React, {
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
  type ReactElement,
  type ReactNode,
} from 'react';
import type {StyleProp, ViewStyle} from 'react-native';
import {
  Animated,
  Easing,
  Keyboard,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import {
  initialWindowMetrics,
  SafeAreaInsetsContext,
} from 'react-native-safe-area-context';

import {useTheme} from '../../../providers/ThemeProvider';
import {useReduceMotion} from '../../uis/Calendar/useCalendarState';
import {shouldDismissSheet} from './utils';

type Styles = {
  /** The dimmed layer over the screen behind the sheet. */
  backdrop?: StyleProp<ViewStyle>;
  /** The panel itself. It is applied after `style`. */
  sheet?: StyleProp<ViewStyle>;
  /** The small bar at the top of the sheet. */
  handle?: StyleProp<ViewStyle>;
};

export type BottomSheetProps = {
  /**
   * Identifies the component in tests. The backdrop, the sheet and the
   * handle derive theirs from it: `bottom-sheet-backdrop`,
   * `bottom-sheet-sheet`, `bottom-sheet-handle`.
   */
  testID?: string;
  /**
   * Whether the sheet is open. It slides in and out when this changes, and
   * nothing is rendered once it has closed.
   */
  visible: boolean;
  /**
   * Called when the user asks to close the sheet: a press outside it, a drag
   * down on its handle, Escape, or the Android back button. Set `visible` to
   * `false` in response.
   */
  onDismiss: () => void;
  /**
   * The content of the sheet. The sheet grows with it up to 90% of the
   * window height and does not scroll: put a long list in a list or scroll
   * view of its own. While the keyboard is open the sheet sits above it, and
   * 90% is of the room that is left.
   */
  children?: ReactNode;
  /**
   * `false` keeps the sheet open until the app closes it: the gestures above
   * do nothing. Use it when a choice is required.
   */
  dismissible?: boolean;
  /**
   * The grabber at the top, which is also the drag target. Without it the
   * sheet cannot be dragged down.
   */
  showHandle?: boolean;
  /** Opacity of the black layer behind the sheet once it is open, 0 to 1. */
  backdropOpacity?: number;
  /** Names the sheet for assistive technology. */
  accessibilityLabel?: string;
  /**
   * Label of the area outside the sheet, which closes it. Pass a translated
   * string in an application that is not in English. It is not used with
   * `dismissible={false}`, where that area is not a button.
   */
  closeAccessibilityLabel?: string;
  /** Style of the panel. `styles.sheet` is applied after it. */
  style?: StyleProp<ViewStyle>;
  /** Styles for each part: `backdrop`, `sheet` and `handle`. */
  styles?: Styles;
};

const OPEN_MS = 250;
const CLOSE_MS = 200;
const MAX_HEIGHT = 0.9;

export function BottomSheet({
  testID = 'bottom-sheet',
  visible,
  onDismiss,
  children,
  dismissible = true,
  showHandle = true,
  backdropOpacity = 0.4,
  accessibilityLabel,
  closeAccessibilityLabel = 'Close',
  style,
  styles,
}: BottomSheetProps): ReactElement | null {
  const {theme} = useTheme();
  const reduceMotion = useReduceMotion();
  const {height: windowHeight} = useWindowDimensions();
  const insets = useContext(SafeAreaInsetsContext);
  // The modal covers the whole screen, whatever part of it the nearest
  // provider covers. A provider that stops above the home indicator reports
  // no inset there, so the screen's own inset is the floor.
  const bottomInset = Math.max(
    insets?.bottom ?? 0,
    initialWindowMetrics?.insets.bottom ?? 0,
  );
  // The modal stays mounted while the sheet slides out.
  const [mounted, setMounted] = useState(visible);
  // 0 is closed, 1 is open.
  const progress = useRef(new Animated.Value(visible ? 1 : 0)).current;
  const dragY = useRef(new Animated.Value(0)).current;
  const sheetHeight = useRef(windowHeight);
  const root = useRef<ComponentRef<typeof View>>(null);
  // Counts the drags that asked to close the sheet.
  const [releases, setReleases] = useState(0);
  // How much of the modal the keyboard covers, in points.
  const [keyboardInset, setKeyboardInset] = useState(0);

  const latest = useRef({dismissible, onDismiss});
  latest.current = {dismissible, onDismiss};

  if (visible && !mounted) {
    setMounted(true);
  }

  useEffect(() => {
    if (!mounted) {
      return;
    }

    if (reduceMotion) {
      progress.setValue(visible ? 1 : 0);
      dragY.setValue(0);

      if (!visible) {
        setMounted(false);
      }

      return;
    }

    const transition = Animated.timing(progress, {
      toValue: visible ? 1 : 0,
      duration: visible ? OPEN_MS : CLOSE_MS,
      easing: visible ? Easing.out(Easing.cubic) : Easing.in(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web',
    });

    transition.start(({finished}) => {
      if (finished && !visible) {
        dragY.setValue(0);
        setMounted(false);
      }
    });

    return () => transition.stop();
  }, [dragY, mounted, progress, reduceMotion, visible]);

  // A sheet that is open rests in place. It may not be there yet: when a drag
  // asked to close it and the app kept it open, and when it is shown again
  // while it was still sliding out from where a drag had left it.
  useEffect(() => {
    if (!mounted || !visible) {
      return;
    }

    const settle = Animated.timing(dragY, {
      toValue: 0,
      duration: reduceMotion ? 0 : CLOSE_MS,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web',
    });

    settle.start();

    return () => settle.stop();
  }, [dragY, mounted, reduceMotion, releases, visible]);

  useEffect(() => {
    // A browser moves its own viewport for the keyboard.
    if (!mounted || Platform.OS === 'web') {
      return;
    }

    const ios = Platform.OS === 'ios';
    const shown = Keyboard.addListener(
      ios ? 'keyboardWillShow' : 'keyboardDidShow',
      (event) => {
        const keyboardTop = event.endCoordinates.screenY;

        // Measured, not taken from the event: a window that the system has
        // resized for the keyboard ends above it already.
        root.current?.measureInWindow((_x, y, _width, height) => {
          if (ios) Keyboard.scheduleLayoutAnimation(event);
          setKeyboardInset(Math.max(0, y + height - keyboardTop));
        });
      },
    );
    const hidden = Keyboard.addListener(
      ios ? 'keyboardWillHide' : 'keyboardDidHide',
      (event) => {
        if (ios) Keyboard.scheduleLayoutAnimation(event);
        setKeyboardInset(0);
      },
    );

    return () => {
      shown.remove();
      hidden.remove();
      setKeyboardInset(0);
    };
  }, [mounted]);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        // The handle has to take the touch when it starts. React Native's
        // Modal claims every touch nothing inside it claimed, and a view below
        // the responder is never asked again once the finger moves, so waiting
        // for the move left the handle without a drag on iOS and Android.
        onStartShouldSetPanResponder: () => latest.current.dismissible,
        onMoveShouldSetPanResponder: (_event, gesture) =>
          latest.current.dismissible &&
          gesture.dy > 4 &&
          Math.abs(gesture.dy) > Math.abs(gesture.dx),
        onPanResponderMove: (_event, gesture) => {
          dragY.setValue(Math.max(0, gesture.dy));
        },
        onPanResponderRelease: (_event, gesture) => {
          if (shouldDismissSheet(gesture.dy, gesture.vy, sheetHeight.current)) {
            latest.current.onDismiss();
            // Rendered together with the answer of the app.
            setReleases((count) => count + 1);

            return;
          }

          Animated.spring(dragY, {
            toValue: 0,
            bounciness: 0,
            useNativeDriver: Platform.OS !== 'web',
          }).start();
        },
        onPanResponderTerminate: () => {
          dragY.setValue(0);
        },
      }),
    [dragY],
  );

  if (!mounted) {
    return null;
  }

  const dismiss = (): void => {
    if (dismissible) {
      onDismiss();
    }
  };

  return (
    <Modal
      animationType="none"
      onRequestClose={dismiss}
      statusBarTranslucent
      transparent
      visible
    >
      <View
        ref={root}
        style={[baseStyles.root, {paddingBottom: keyboardInset}]}
        testID={testID}
      >
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            {
              opacity: progress.interpolate({
                inputRange: [0, 1],
                outputRange: [0, backdropOpacity],
              }),
              backgroundColor: '#000000',
            },
            styles?.backdrop,
          ]}
        />
        {dismissible ? (
          <Pressable
            accessibilityLabel={closeAccessibilityLabel}
            accessibilityRole="button"
            onPress={dismiss}
            style={StyleSheet.absoluteFill}
            testID={`${testID}-backdrop`}
          />
        ) : (
          // Nothing to press when the sheet cannot be dismissed, so nothing
          // to read or to focus either. A pressable stays a named tab stop
          // on the web whatever `accessible` says.
          <View
            accessible={false}
            aria-hidden
            importantForAccessibility="no"
            style={StyleSheet.absoluteFill}
            testID={`${testID}-backdrop`}
          />
        )}
        <Animated.View
          accessibilityLabel={accessibilityLabel}
          accessibilityViewIsModal
          aria-label={accessibilityLabel}
          aria-modal
          // VoiceOver hides everything outside a modal view, the close area
          // included, so its escape gesture has to close the sheet.
          onAccessibilityEscape={dismiss}
          onLayout={(event) => {
            sheetHeight.current = event.nativeEvent.layout.height;
          }}
          role="dialog"
          style={[
            baseStyles.sheet,
            {
              backgroundColor: theme.bg.basic,
              maxHeight: (windowHeight - keyboardInset) * MAX_HEIGHT,
              // The keyboard covers the home indicator.
              paddingBottom: 16 + (keyboardInset > 0 ? 0 : bottomInset),
              transform: [
                {
                  translateY: Animated.add(
                    progress.interpolate({
                      inputRange: [0, 1],
                      outputRange: [windowHeight, 0],
                    }),
                    dragY,
                  ),
                },
              ],
            },
            style,
            styles?.sheet,
          ]}
          testID={`${testID}-sheet`}
        >
          {showHandle ? (
            <View
              {...panResponder.panHandlers}
              style={baseStyles.handleArea}
              testID={`${testID}-handle`}
            >
              <View
                style={[
                  baseStyles.handle,
                  {backgroundColor: theme.role.border},
                  styles?.handle,
                ]}
              />
            </View>
          ) : null}
          {children}
        </Animated.View>
      </View>
    </Modal>
  );
}

const baseStyles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  handleArea: {
    alignItems: 'center',
    // A comfortable drag target around the small grabber.
    height: 28,
    justifyContent: 'center',
    marginBottom: 4,
  },
  handle: {
    borderRadius: 2,
    height: 4,
    width: 36,
  },
});

export default BottomSheet;
