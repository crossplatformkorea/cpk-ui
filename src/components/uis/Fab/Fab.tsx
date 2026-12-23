import React, {
  useLayoutEffect,
  useMemo,
  useRef,
  useCallback,
  useState,
  type ReactElement,
} from 'react';
import type {LayoutChangeEvent, StyleProp, ViewStyle} from 'react-native';
import {Animated, Easing, Platform, View} from 'react-native';
import type {IconName} from '../Icon/Icon';
import type {ButtonSizeType} from '../Button/Button';
import {IconButton} from '../IconButton/IconButton';
import {useReduceMotion} from '../../../hooks/useReduceMotion';

type Styles = {
  /** The view around the main button, the one that rotates. */
  Fab?: StyleProp<ViewStyle>;
  /** The view around each action, the one that slides up. */
  FabItem?: StyleProp<ViewStyle>;
};

/** One action of a `Fab`: its icon, or its icon and what the action does. */
export type FabAction =
  | IconName
  | {
      /** The icon of the action. `onPressItem` reports this name. */
      icon: IconName;
      /** What the action does, for assistive technology: "Search". */
      accessibilityLabel: string;
    };

/** The names of the main button of a `Fab`, for assistive technology. */
export type FabLabels = {
  /** Names the main button while the actions are closed. "Open actions". */
  open?: string;
  /** Names the main button while the actions are open. "Close actions". */
  close?: string;
};

const DEFAULT_LABELS = {open: 'Open actions', close: 'Close actions'};

const toAction = (
  item: FabAction,
): {icon: IconName; accessibilityLabel?: string} =>
  typeof item === 'string' ? {icon: item} : item;

export type FabProps = {
  /**
   * Whether the actions are spread out above the main button. Keep it in
   * state and flip it in `onPressFab`. While it is false the actions sit
   * behind the main button, disabled and hidden from assistive technology.
   */
  isActive?: boolean;
  /**
   * The actions, one button per entry, listed upward from the main button.
   * An entry is an icon name, or an object with the `icon` and an
   * `accessibilityLabel` that says what the action does. An action without a
   * label is announced by its icon name. Leave the list empty for a floating
   * button with a single action.
   */
  icons?: FabAction[];
  /**
   * How long the main button takes to rotate and the actions to slide, in
   * milliseconds. `0` moves them at once, and so does the reduced-motion
   * setting of the device.
   */
  animationDuration?: number;
  /**
   * Called when the user presses the main button. The component does not
   * open itself: change `isActive` here.
   */
  onPressFab: () => void;
  /**
   * Called with the icon name of the action the user pressed, also when the
   * entry is an object. The actions stay open until `isActive` is false
   * again.
   */
  onPressItem?: (item?: IconName) => void;
  /**
   * The icon size of the main button and of every action: `small` 16,
   * `medium` 24, `large` 32, or a number of points.
   */
  buttonSize?: ButtonSizeType | number;
  /**
   * The icon of the main button. It turns 45 degrees while the actions are
   * open, so the default `Plus` becomes a close mark.
   */
  fabIcon?: IconName;
  /**
   * The space between two actions when they are open, in points. It is 12
   * by default.
   */
  gap?: number;
  /**
   * The names of the main button for assistive technology, so that an
   * application can translate them. A name left out falls back to the
   * `accessibilityLabel` in `iconButtonProps`, then to the English default.
   */
  labels?: FabLabels;
  /**
   * Style of the outer view. By default it floats 10 points from the bottom
   * right corner of its parent, above the other content.
   */
  style?: StyleProp<ViewStyle>;
  /** Styles for each part: `Fab` and `FabItem`. */
  styles?: Styles;
  /**
   * Props passed to the main button and to every action, such as `type`,
   * `color` or `styles`. An `accessibilityLabel` given here names the main
   * button and every action that has no label of its own alike; prefer
   * `labels` and a label per entry of `icons`. A `testID` applies to the
   * main button only.
   */
  iconButtonProps?: Omit<
    React.ComponentProps<typeof IconButton>,
    'icon' | 'onPress' | 'size'
  >;
};

function FloatingActionButtons({
  isActive = false,
  style,
  styles,
  fabIcon = 'Plus',
  icons = [],
  onPressFab,
  onPressItem,
  buttonSize = 'medium',
  gap = 12,
  labels,
  animationDuration = 200,
  iconButtonProps,
}: FabProps): ReactElement {
  const {Fab, FabItem} = styles ?? {};
  const reduceMotion = useReduceMotion();

  const spinValue = useRef(new Animated.Value(0));
  const positionValue = useRef(new Animated.Value(0));
  // True from the start of the way out to the end of the way back. The actions
  // take no press as soon as they start back, but they look disabled only once
  // the main button covers them.
  const [uncovered, setUncovered] = useState(isActive);
  const inert = !isActive && !uncovered;
  // State, not a ref: the offsets below have to follow the measurement.
  const [fabHeight, setFabHeight] = useState(0);

  // Memoize animation configuration
  const animationConfig = useMemo(
    () => ({
      // With reduced motion the actions appear and disappear in place.
      duration: reduceMotion ? 0 : animationDuration,
      easing: Easing.linear,
      useNativeDriver: Platform.OS !== 'web',
    }),
    [animationDuration, reduceMotion],
  );

  useLayoutEffect(() => {
    if (isActive) setUncovered(true);

    const config = {
      toValue: isActive ? 1 : 0,
      ...animationConfig,
    };

    Animated.parallel([
      Animated.timing(spinValue.current, config),
      Animated.timing(positionValue.current, config),
    ]).start(({finished}) => {
      if (finished && !isActive) setUncovered(false);
    });
  }, [isActive, animationConfig]);

  // Memoize offsets calculation
  const offsets = useMemo(
    () =>
      icons?.map((_, idx) =>
        positionValue.current.interpolate({
          inputRange: [0, 1],
          outputRange: [0, -1 * (idx + 1) * (fabHeight + gap)],
        }),
      ),
    [icons, gap, fabHeight],
  );

  // Memoize layout handler
  const onLayout = useCallback((e: LayoutChangeEvent): void => {
    setFabHeight(e.nativeEvent.layout.height);
  }, []);

  // Memoize item press handler
  const handleItemPress = useCallback(
    (icon: IconName) => {
      onPressItem?.(icon);
    },
    [onPressItem],
  );

  // Memoize main FAB press handler
  const handleFabPress = useCallback(() => {
    onPressFab();
  }, [onPressFab]);

  // Memoize container styles
  const containerStyles = useMemo(
    () => [
      {
        position: 'absolute' as const,
        right: 10,
        bottom: 10,
        zIndex: 999,
      },
      style,
    ],
    [style],
  );

  // Memoize spin interpolation
  const spinInterpolation = useMemo(
    () =>
      spinValue.current.interpolate({
        inputRange: [0, 1],
        outputRange: ['0deg', '45deg'],
      }),
    [],
  );

  // Memoize main FAB styles
  const mainFabStyles = useMemo(
    () => [
      {
        // The main button comes first, so that focus and reading reach the
        // actions after it. It still has to cover the closed actions.
        zIndex: 1,
        transform: [{rotate: spinInterpolation}],
      },
      Fab,
    ],
    [spinInterpolation, Fab],
  );

  // Memoize icon items rendering
  const iconItems = useMemo(
    () =>
      icons.map(toAction).map(({icon, accessibilityLabel}, idx) => (
        <Animated.View
          accessibilityElementsHidden={!isActive}
          aria-hidden={!isActive}
          importantForAccessibility={isActive ? 'auto' : 'no-hide-descendants'}
          key={`${icon}-${idx}`}
          style={[
            {
              pointerEvents: isActive ? 'auto' : 'none',
              position: 'absolute' as const,
              transform: [{translateY: offsets[idx]}],
            },
            FabItem,
          ]}
          testID={`fab-item-${icon}`}
        >
          <IconButton
            {...iconButtonProps}
            accessibilityLabel={
              accessibilityLabel ?? iconButtonProps?.accessibilityLabel
            }
            disabled={inert || iconButtonProps?.disabled}
            icon={icon}
            onPress={isActive ? () => handleItemPress(icon) : undefined}
            size={buttonSize}
            testID={icon}
          />
        </Animated.View>
      )),
    [
      icons,
      offsets,
      FabItem,
      handleItemPress,
      buttonSize,
      iconButtonProps,
      inert,
      isActive,
    ],
  );

  const mainTouchableProps = useMemo(
    () => ({
      ...iconButtonProps?.touchableHighlightProps,
      accessibilityState: {
        ...iconButtonProps?.touchableHighlightProps?.accessibilityState,
        expanded: isActive,
      },
      'aria-expanded': isActive,
    }),
    [iconButtonProps?.touchableHighlightProps, isActive],
  );

  return (
    <View style={containerStyles}>
      <Animated.View onLayout={onLayout} style={mainFabStyles}>
        <IconButton
          {...iconButtonProps}
          accessibilityLabel={
            (isActive ? labels?.close : labels?.open) ??
            iconButtonProps?.accessibilityLabel ??
            (isActive ? DEFAULT_LABELS.close : DEFAULT_LABELS.open)
          }
          icon={fabIcon}
          onPress={handleFabPress}
          size={buttonSize}
          testID={iconButtonProps?.testID ?? 'fab-toggle'}
          touchableHighlightProps={mainTouchableProps}
        />
      </Animated.View>
      {iconItems}
    </View>
  );
}

export {FloatingActionButtons as Fab};
