import {useMemo, useRef} from 'react';
import {Platform, type GestureResponderEvent} from 'react-native';

/** A finger that moved farther than this, in points, was scrolling. */
const MAX_TAP_TRAVEL = 10;
/** A touch longer than this, in milliseconds, was not a tap. */
const MAX_TAP_DURATION = 500;

type PressProps = {
  onPressIn?: () => void;
  onTouchStart?: (event: GestureResponderEvent) => void;
  onTouchEnd?: (event: GestureResponderEvent) => void;
  onTouchCancel?: () => void;
};

/**
 * Props for a `Pressable` that must take a tap while the keyboard is open.
 *
 * A scroll view without `keyboardShouldPersistTaps` takes every touch that
 * starts while the keyboard is open and only closes the keyboard with it.
 * It does so for all its descendants in the React tree, and what a `Modal`
 * shows is still a descendant of the scroll view the modal was rendered in.
 * So an option under a search field, in a sheet opened from a form that
 * scrolls, needed two taps: one for the keyboard, one for itself.
 *
 * The touch events themselves still arrive. When a touch starts and ends on
 * the pressable as a tap and the pressable was never pressed in, `press` is
 * called from the touch. The keyboard closes all the same.
 *
 * The web has no such scroll view, and gets no props.
 *
 * @param press What a press does. Nothing is added without it.
 */
export function usePressUnderKeyboardDismissal(
  press: (() => void) | undefined,
): PressProps {
  const touch = useRef<{x: number; y: number; at: number} | null>(null);
  const pressedIn = useRef(false);
  const latestPress = useRef(press);
  latestPress.current = press;

  const enabled = Platform.OS !== 'web' && !!press;

  return useMemo<PressProps>(
    () =>
      enabled
        ? {
            // The pressable has the touch: its own `onPress` follows.
            onPressIn: () => {
              pressedIn.current = true;
            },
            onTouchStart: ({nativeEvent}) => {
              pressedIn.current = false;
              touch.current =
                nativeEvent.touches.length === 1
                  ? {
                      x: nativeEvent.pageX,
                      y: nativeEvent.pageY,
                      at: nativeEvent.timestamp,
                    }
                  : null;
            },
            onTouchEnd: ({nativeEvent}) => {
              const start = touch.current;

              touch.current = null;

              if (!start || pressedIn.current) return;

              const travel = Math.hypot(
                nativeEvent.pageX - start.x,
                nativeEvent.pageY - start.y,
              );

              if (
                travel <= MAX_TAP_TRAVEL &&
                nativeEvent.timestamp - start.at <= MAX_TAP_DURATION
              ) {
                latestPress.current?.();
              }
            },
            onTouchCancel: () => {
              touch.current = null;
            },
          }
        : {},
    [enabled],
  );
}
