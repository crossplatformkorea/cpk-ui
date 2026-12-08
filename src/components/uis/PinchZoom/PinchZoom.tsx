import React, {
  useCallback,
  forwardRef,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type PropsWithChildren,
  type ReactElement,
  type Ref,
} from 'react';
import {
  Platform,
  StyleSheet,
  type AccessibilityActionEvent,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import {Gesture, GestureDetector} from 'react-native-gesture-handler';
import Animated, {
  ReduceMotion,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  type SharedValue,
} from 'react-native-reanimated';

import {keyOf, type KeyEventLike} from '../../../utils/keyboard';

export type PinchZoomProps = PropsWithChildren<{
  /**
   * Style of the view that is zoomed and moved. Do not put a `transform` in
   * it: that replaces the zoom transform, so pinching stops working. Wrap
   * the component in a view for a transform of your own.
   */
  style?: StyleProp<ViewStyle>;
  /**
   * Names the zoomed view for assistive technology and lets it be zoomed
   * without a gesture. The view becomes one adjustable element whose value
   * is the scale, such as "150%". A screen reader's increment and decrement
   * actions, and the arrow keys on the web, zoom in and out by half the
   * original size between `minScale` and `maxScale`. The children are then
   * not read one by one, so say what they show in this name. Without it the
   * view has no role and zoom answers gestures only.
   */
  accessibilityLabel?: string;
  /**
   * Called with the scale the content settles at when a pinch or a drag
   * ends, when `setValues` is called, and when an accessibility action or a
   * key zooms. It is not called while the fingers move. 1 is the original
   * size.
   */
  onScaleChanged?(value: number): void;
  /**
   * Called with the offset the content settles at, in points from its
   * centered position, when a pinch or a drag ends, and when `setValues`
   * sets a position or a new scale pulls the content back inside the frame.
   */
  onTranslateChanged?(valueXY: {x: number; y: number}): void;
  /**
   * Called when a pinch starts, and when a one-finger drag starts on zoomed
   * content. Use it to stop a parent pager or scroll view from scrolling.
   */
  onInteractionStart?(): void;
  /**
   * Called when a pinch or a drag ends, after `onScaleChanged` and
   * `onTranslateChanged`.
   */
  onInteractionEnd?(): void;
  /**
   * Called right after `onInteractionEnd`, when the fingers lift. It does
   * not wait for the content to spring back into place.
   */
  onRelease?(): void;
  /**
   * Lets the content move past the edge of its frame on the given axis, so
   * empty space can show beside it. Without it the content stops at the
   * edges of the frame.
   */
  allowEmpty?: {x?: boolean; y?: boolean};
  /**
   * Springs the content to its resting scale and position when a gesture
   * ends. The position is already held inside the frame while the fingers
   * move, so turning this off changes little: content that returns to
   * `minScale` then keeps its offset instead of moving back to the center.
   */
  fixOverflowAfterRelease?: boolean;
  /**
   * The smallest scale a pinch can reach. Values below 0.1 are raised to
   * 0.1. The content starts at its original size, 1, so a value below 1
   * lets it be pinched smaller than it starts. A value above 1 is also the
   * scale the content starts at.
   */
  minScale?: number;
  /**
   * The largest scale a pinch can reach. A value below `minScale` is raised
   * to it. A value below 1 is also the scale the content starts at.
   */
  maxScale?: number;
  /**
   * Identifies the zoomed view in tests. The gestures derive theirs from it:
   * `pinch-zoom-container-pinch` and `pinch-zoom-container-pan`.
   */
  testID?: string;
}>;

export interface PinchZoomRef {
  /**
   * The live scale and position as Reanimated shared values. Read them in
   * an animated style to move something else with the content, such as a
   * zoom indicator.
   */
  animatedValue: {
    /** The current scale. 1 is the original size. */
    scale: SharedValue<number>;
    /** The current offset from the centered position, in points. */
    translate: {x: SharedValue<number>; y: SharedValue<number>};
  };
  /**
   * Sets the scale, the position or both at once, without animation. Use it
   * for a reset button or for zoom buttons. The scale is kept between
   * `minScale` and `maxScale`. The position is held inside the frame at the
   * new scale, as a drag is, except on an axis named in `allowEmpty` and
   * before the view is measured. `onScaleChanged` is called, and
   * `onTranslateChanged` when a position is given or the content had to move
   * back inside the frame.
   */
  setValues(_: {scale?: number; translate?: {x: number; y: number}}): void;
}

const spring = {
  damping: 22,
  mass: 0.75,
  reduceMotion: ReduceMotion.System,
  stiffness: 240,
};

function clampValue(value: number, min: number, max: number): number {
  'worklet';
  return Math.min(Math.max(value, min), max);
}

function axisBoundary(scale: number, size: number): number {
  'worklet';
  return Math.max(0, ((scale - 1) * size) / 2);
}

/** How far one accessibility action or one arrow key zooms. */
const ZOOM_STEP = 0.5;
const ZOOM_ACTIONS = [{name: 'increment'}, {name: 'decrement'}];

function percent(scale: number): number {
  return Math.round(scale * 100);
}

function PinchZoomContainer(
  {
    style,
    children,
    accessibilityLabel,
    onScaleChanged,
    onTranslateChanged,
    onInteractionStart,
    onInteractionEnd,
    onRelease,
    allowEmpty,
    fixOverflowAfterRelease = true,
    minScale = 1,
    maxScale = 4,
    testID = 'pinch-zoom-container',
  }: PinchZoomProps,
  ref: Ref<PinchZoomRef>,
): ReactElement {
  const lowerScale = Math.max(0.1, minScale);
  const upperScale = Math.max(lowerScale, maxScale);
  // The scale the content starts at, and the scale at or below which a
  // one-finger drag has nothing to move and is left to the parent: the
  // original size, brought into the allowed range.
  const restScale = clampValue(1, lowerScale, upperScale);
  const labeled = Boolean(accessibilityLabel);
  const width = useSharedValue(0);
  const height = useSharedValue(0);
  const scale = useSharedValue(restScale);
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const startScale = useSharedValue(restScale);
  const startTranslateX = useSharedValue(0);
  const startTranslateY = useSharedValue(0);
  // The settled scale. The ref has it for every view. The state is the copy
  // the accessibility value renders from, and follows only for a labeled
  // view, so an unlabeled one never renders because of a zoom.
  const settledScale = useRef(restScale);
  const [zoomLevel, setZoomLevel] = useState(restScale);
  const trackZoom = useCallback(
    (nextScale: number): void => {
      settledScale.current = nextScale;
      if (labeled) setZoomLevel(nextScale);
    },
    [labeled],
  );

  // A view that gets its label after it was zoomed reports the scale it is
  // at, before the value is read or a zoom action steps from it.
  useLayoutEffect(() => {
    if (labeled) setZoomLevel(settledScale.current);
  }, [labeled]);

  const notifySettled = useCallback(
    (nextScale: number, x: number, y: number): void => {
      trackZoom(nextScale);
      onScaleChanged?.(nextScale);
      onTranslateChanged?.({x, y});
      onInteractionEnd?.();
      onRelease?.();
    },
    [
      onInteractionEnd,
      onRelease,
      onScaleChanged,
      onTranslateChanged,
      trackZoom,
    ],
  );

  const pinch = useMemo(
    () =>
      Gesture.Pinch()
        .withTestId(`${testID}-pinch`)
        .onStart(() => {
          startScale.set(scale.get());
          startTranslateX.set(translateX.get());
          startTranslateY.set(translateY.get());
          if (onInteractionStart) runOnJS(onInteractionStart)();
        })
        .onUpdate((event) => {
          const previousScale = Math.max(startScale.get(), 0.1);
          const nextScale = clampValue(
            previousScale * event.scale,
            lowerScale,
            upperScale,
          );
          const ratio = nextScale / previousScale;
          const originX = event.focalX - width.get() / 2;
          const originY = event.focalY - height.get() / 2;
          const nextX =
            startTranslateX.get() +
            (1 - ratio) * (originX - startTranslateX.get());
          const nextY =
            startTranslateY.get() +
            (1 - ratio) * (originY - startTranslateY.get());
          const boundX = axisBoundary(nextScale, width.get());
          const boundY = axisBoundary(nextScale, height.get());

          scale.set(nextScale);
          translateX.set(
            allowEmpty?.x ? nextX : clampValue(nextX, -boundX, boundX),
          );
          translateY.set(
            allowEmpty?.y ? nextY : clampValue(nextY, -boundY, boundY),
          );
        })
        .onEnd(() => {
          const nextScale = scale.get();
          const shouldReset = nextScale <= lowerScale + 0.001;
          const settledScale = shouldReset ? lowerScale : nextScale;
          const boundX = axisBoundary(settledScale, width.get());
          const boundY = axisBoundary(settledScale, height.get());
          const settledX = shouldReset
            ? 0
            : allowEmpty?.x
              ? translateX.get()
              : clampValue(translateX.get(), -boundX, boundX);
          const settledY = shouldReset
            ? 0
            : allowEmpty?.y
              ? translateY.get()
              : clampValue(translateY.get(), -boundY, boundY);

          if (fixOverflowAfterRelease) {
            scale.set(withSpring(settledScale, spring));
            translateX.set(withSpring(settledX, spring));
            translateY.set(withSpring(settledY, spring));
          }
          runOnJS(notifySettled)(settledScale, settledX, settledY);
        }),
    [
      allowEmpty?.x,
      allowEmpty?.y,
      fixOverflowAfterRelease,
      height,
      lowerScale,
      notifySettled,
      onInteractionStart,
      scale,
      startScale,
      startTranslateX,
      startTranslateY,
      testID,
      translateX,
      translateY,
      upperScale,
      width,
    ],
  );

  const pan = useMemo(
    () =>
      Gesture.Pan()
        .withTestId(`${testID}-pan`)
        .maxPointers(1)
        .manualActivation(true)
        .onTouchesMove((event, manager) => {
          // Ignoring movement after activation still steals a native pager's
          // touch stream. Yield before activation while the image is at rest.
          if (event.numberOfTouches !== 1 || scale.get() <= restScale + 0.001) {
            manager.fail();
            return;
          }
          manager.activate();
        })
        .onStart(() => {
          startTranslateX.set(translateX.get());
          startTranslateY.set(translateY.get());
          if (scale.get() > restScale + 0.001 && onInteractionStart)
            runOnJS(onInteractionStart)();
        })
        .onUpdate((event) => {
          if (scale.get() <= restScale + 0.001) return;
          const boundX = axisBoundary(scale.get(), width.get());
          const boundY = axisBoundary(scale.get(), height.get());
          const nextX = startTranslateX.get() + event.translationX;
          const nextY = startTranslateY.get() + event.translationY;
          translateX.set(
            allowEmpty?.x ? nextX : clampValue(nextX, -boundX, boundX),
          );
          translateY.set(
            allowEmpty?.y ? nextY : clampValue(nextY, -boundY, boundY),
          );
        })
        .onEnd(() => {
          const nextScale = scale.get();
          const boundX = axisBoundary(nextScale, width.get());
          const boundY = axisBoundary(nextScale, height.get());
          const settledX = allowEmpty?.x
            ? translateX.get()
            : clampValue(translateX.get(), -boundX, boundX);
          const settledY = allowEmpty?.y
            ? translateY.get()
            : clampValue(translateY.get(), -boundY, boundY);

          if (fixOverflowAfterRelease) {
            translateX.set(withSpring(settledX, spring));
            translateY.set(withSpring(settledY, spring));
          }
          runOnJS(notifySettled)(nextScale, settledX, settledY);
        }),
    [
      allowEmpty?.x,
      allowEmpty?.y,
      fixOverflowAfterRelease,
      height,
      notifySettled,
      onInteractionStart,
      restScale,
      scale,
      startTranslateX,
      startTranslateY,
      testID,
      translateX,
      translateY,
      width,
    ],
  );

  const gesture = useMemo(() => Gesture.Simultaneous(pinch, pan), [pan, pinch]);
  const animatedStyle = useAnimatedStyle<ViewStyle>(() => ({
    transform: [
      {translateX: translateX.get()},
      {translateY: translateY.get()},
      {scale: scale.get()},
    ] as const,
  }));

  const setValues = useCallback<PinchZoomRef['setValues']>(
    (values) => {
      const nextScale = clampValue(
        values.scale ?? scale.get(),
        lowerScale,
        upperScale,
      );
      const frameWidth = width.get();
      const frameHeight = height.get();
      // The bounds are not known before the first layout.
      const measured = frameWidth > 0 && frameHeight > 0;
      const boundX = axisBoundary(nextScale, frameWidth);
      const boundY = axisBoundary(nextScale, frameHeight);
      const targetX = values.translate?.x ?? translateX.get();
      const targetY = values.translate?.y ?? translateY.get();
      // The same bounds a pinch and a drag keep.
      const nextX =
        allowEmpty?.x || !measured
          ? targetX
          : clampValue(targetX, -boundX, boundX);
      const nextY =
        allowEmpty?.y || !measured
          ? targetY
          : clampValue(targetY, -boundY, boundY);
      const moved =
        values.translate !== undefined ||
        nextX !== translateX.get() ||
        nextY !== translateY.get();

      scale.set(nextScale);
      if (moved) {
        translateX.set(nextX);
        translateY.set(nextY);
      }
      trackZoom(nextScale);
      onScaleChanged?.(nextScale);
      if (moved) onTranslateChanged?.({x: nextX, y: nextY});
    },
    [
      allowEmpty?.x,
      allowEmpty?.y,
      height,
      lowerScale,
      onScaleChanged,
      onTranslateChanged,
      scale,
      trackZoom,
      translateX,
      translateY,
      upperScale,
      width,
    ],
  );

  useImperativeHandle(
    ref,
    () => ({
      animatedValue: {scale, translate: {x: translateX, y: translateY}},
      setValues,
    }),
    [scale, setValues, translateX, translateY],
  );

  const zoomTo = (target: number): void => {
    const nextScale = clampValue(target, lowerScale, upperScale);
    if (nextScale !== zoomLevel) setValues({scale: nextScale});
  };

  const onAccessibilityAction = (event: AccessibilityActionEvent): void => {
    if (event.nativeEvent.actionName === 'increment') {
      zoomTo(zoomLevel + ZOOM_STEP);
    } else if (event.nativeEvent.actionName === 'decrement') {
      zoomTo(zoomLevel - ZOOM_STEP);
    }
  };

  const onKeyDown = (event: KeyEventLike): void => {
    const targets: Record<string, number> = {
      ArrowUp: zoomLevel + ZOOM_STEP,
      ArrowRight: zoomLevel + ZOOM_STEP,
      ArrowDown: zoomLevel - ZOOM_STEP,
      ArrowLeft: zoomLevel - ZOOM_STEP,
      Home: lowerScale,
      End: upperScale,
    };
    const key = keyOf(event);

    if (key !== undefined && key in targets) {
      event.preventDefault?.();
      zoomTo(targets[key]);
    }
  };

  // Only a labeled view is an accessibility element. Without a name the
  // view stays out of the way and the children keep their own roles.
  const zoomText = `${percent(zoomLevel)}%`;
  const adjustable = labeled
    ? {
        accessibilityActions: ZOOM_ACTIONS,
        accessibilityLabel,
        accessibilityRole: 'adjustable' as const,
        accessibilityValue: {
          min: percent(lowerScale),
          max: percent(upperScale),
          now: percent(zoomLevel),
          text: zoomText,
        },
        accessible: true,
        // react-native-web reads the aria props, not accessibilityValue.
        'aria-valuemax': percent(upperScale),
        'aria-valuemin': percent(lowerScale),
        'aria-valuenow': percent(zoomLevel),
        'aria-valuetext': zoomText,
        onAccessibilityAction,
        tabIndex: 0 as const,
        ...(Platform.OS === 'web' ? {onKeyDown} : null),
      }
    : null;

  const flattenedStyle = StyleSheet.flatten(style);
  if (__DEV__ && flattenedStyle?.transform) {
    console.warn(
      'PinchZoom: passing transform in style prop will disable pinch-zoom functionality. ' +
        'Use a wrapper View for custom transforms instead.',
    );
  }

  const onLayout = ({nativeEvent}: LayoutChangeEvent): void => {
    width.set(nativeEvent.layout.width);
    height.set(nativeEvent.layout.height);
  };

  return (
    <GestureDetector gesture={gesture}>
      <Animated.View
        {...adjustable}
        onLayout={onLayout}
        style={[style, flattenedStyle?.transform ? undefined : animatedStyle]}
        testID={testID}
      >
        {children}
      </Animated.View>
    </GestureDetector>
  );
}

const PinchZoomRoot = forwardRef<PinchZoomRef, PinchZoomProps>(
  PinchZoomContainer,
);

export {PinchZoomRoot as PinchZoom};
