import React, {useState, type ReactElement, type ReactNode} from 'react';
import {
  Platform,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  runOnJS,
  useAnimatedReaction,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  type ScrollHandlerProcessed,
  type SharedValue,
} from 'react-native-reanimated';

import {useReduceMotion} from '../../../hooks/useReduceMotion';
import {useTheme} from '../../../providers/ThemeProvider';

export type ParallaxHeaderStyles = {
  /** The view pinned to the top that holds and clips every other part. */
  container?: StyleProp<ViewStyle>;
  /** The colored background that slides up as the list scrolls. */
  surface?: StyleProp<ViewStyle>;
  /** The view around `expandedContent`, below the navigation row. */
  expandedContent?: StyleProp<ViewStyle>;
  /** The view around `collapsedContent`, as tall as `collapsedHeight`. */
  collapsedContent?: StyleProp<ViewStyle>;
  /** The row at the top that holds `children`, as tall as `collapsedHeight`. */
  navigation?: StyleProp<ViewStyle>;
};

export type ParallaxHeaderProps = {
  /**
   * How far the list is scrolled, in points. Take it from
   * `useParallaxHeader()` and pass that hook's `onScroll` to an animated
   * ScrollView, FlatList or FlashList.
   */
  scrollOffset: SharedValue<number>;
  /**
   * Height of the header, in points, while the list is at its top. The
   * header lies over the list, so give the list content the same top padding.
   * A value below `collapsedHeight` is raised to it.
   */
  expandedHeight: number;
  /**
   * Height, in points, of the part that stays on screen. The header reaches
   * it once the list has scrolled by `expandedHeight - collapsedHeight`.
   */
  collapsedHeight: number;
  /** Color of the header. Without it the header takes the theme's `bg.basic`. */
  backgroundColor?: string;
  /**
   * Shown below the navigation row while the header is expanded, such as a
   * large title. It fades out as the header collapses and takes no touches.
   * Once it has faded out it is hidden from assistive technology.
   */
  expandedContent?: ReactNode;
  /**
   * Shown in the collapsed header, such as a small title. It fades in over
   * the last third of the collapse and takes no touches. Until then it is
   * hidden from assistive technology, so a title in both contents is read
   * once.
   */
  collapsedContent?: ReactNode;
  /**
   * Controls that stay at the top the whole time, such as a back button.
   * Only they can be pressed.
   */
  children?: ReactNode;
  /**
   * Styles for each part: `container`, `surface`, `expandedContent`,
   * `collapsedContent` and `navigation`.
   */
  styles?: ParallaxHeaderStyles;
  /** Style of the outer view. It is applied after `styles.container`. */
  style?: StyleProp<ViewStyle>;
  /**
   * Identifies the header in tests. The parts derive theirs from it:
   * `parallax-header-surface`, `-expanded`, `-collapsed` and `-navigation`.
   */
  testID?: string;
};

export type ParallaxHeaderController = {
  /**
   * The scroll position of the list in points, never below zero. Pass it to
   * `ParallaxHeader`.
   */
  scrollOffset: SharedValue<number>;
  /**
   * Keeps `scrollOffset` up to date. Pass it as `onScroll` to an animated
   * ScrollView, FlatList or FlashList.
   */
  onScroll: ScrollHandlerProcessed;
};

/**
 * Creates one UI-thread scroll source shared by the header and any animated
 * ScrollView-compatible list. The handler never schedules a React render.
 */
export function useParallaxHeader(): ParallaxHeaderController {
  const scrollOffset = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => {
    scrollOffset.set(Math.max(event.contentOffset.y, 0));
  });

  return {onScroll, scrollOffset};
}

/**
 * The share of the collapse at which the two contents trade places for
 * assistive technology. The expanded content has faded out at 0.72 and the
 * collapsed content starts to fade in at 0.68, so neither is visible here.
 */
const CONTENT_SWAP_PROGRESS = 0.7;

/** Props that take a faded-out layer away from assistive technology. */
function hiddenWhen(hidden: boolean): {
  accessibilityElementsHidden: boolean;
  'aria-hidden': boolean;
  importantForAccessibility: 'auto' | 'no-hide-descendants';
} {
  return {
    // iOS, the web, then Android.
    accessibilityElementsHidden: hidden,
    'aria-hidden': hidden,
    importantForAccessibility: hidden ? 'no-hide-descendants' : 'auto',
  };
}

/**
 * A list-agnostic collapsing header. Its layout height is fixed; scroll only
 * drives compositor-friendly transforms and opacity on the UI thread. React
 * renders once when the two contents trade places for assistive technology,
 * not on every scroll frame.
 */
export function ParallaxHeader({
  scrollOffset,
  expandedHeight,
  collapsedHeight,
  backgroundColor,
  expandedContent,
  collapsedContent,
  children,
  styles,
  style,
  testID = 'parallax-header',
}: ParallaxHeaderProps): ReactElement {
  const {theme} = useTheme();
  const reduceMotion = useReduceMotion();
  const compactHeight = Math.max(collapsedHeight, 0);
  const fullHeight = Math.max(expandedHeight, compactHeight);
  const collapseDistance = fullHeight - compactHeight;
  const progress = useDerivedValue(() => {
    if (collapseDistance === 0) return 1;
    return Math.min(Math.max(scrollOffset.get() / collapseDistance, 0), 1);
  });
  // Which content is on screen, for assistive technology. With reduced
  // motion the contents swap when the header is fully collapsed; otherwise
  // they cross-fade and trade places where neither is visible.
  const swapProgress = reduceMotion ? 1 : CONTENT_SWAP_PROGRESS;
  const [collapsedShown, setCollapsedShown] = useState(collapseDistance === 0);
  useAnimatedReaction(
    () => progress.get() >= swapProgress,
    (shown, previous) => {
      if (shown !== previous) runOnJS(setCollapsedShown)(shown);
    },
    // Only the web needs the array. On native, Reanimated derives the
    // dependencies from the worklet and warns about an array.
    Platform.OS === 'web' ? [progress, swapProgress] : undefined,
  );

  const surfaceStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateY: -Math.min(
          Math.max(scrollOffset.get(), 0),
          collapseDistance,
        ),
      },
    ],
  }));
  const expandedStyle = useAnimatedStyle(() => {
    const value = progress.get();
    return {
      opacity: reduceMotion
        ? value < 1
          ? 1
          : 0
        : interpolate(value, [0, 0.72, 1], [1, 0, 0], Extrapolation.CLAMP),
      transform: [
        {
          translateY: reduceMotion
            ? 0
            : interpolate(value, [0, 1], [0, -12], Extrapolation.CLAMP),
        },
      ],
    };
  });
  const collapsedStyle = useAnimatedStyle(() => {
    const value = progress.get();
    return {
      opacity: reduceMotion
        ? value >= 1
          ? 1
          : 0
        : interpolate(value, [0, 0.68, 1], [0, 0, 1], Extrapolation.CLAMP),
    };
  });

  return (
    <View
      pointerEvents="box-none"
      style={[
        componentStyles.container,
        {height: fullHeight},
        styles?.container,
        style,
      ]}
      testID={testID}
    >
      <Animated.View
        pointerEvents="none"
        style={[
          componentStyles.surface,
          {
            backgroundColor: backgroundColor ?? theme.bg.basic,
            height: fullHeight,
          },
          styles?.surface,
          surfaceStyle,
        ]}
        testID={`${testID}-surface`}
      >
        <Animated.View
          {...hiddenWhen(collapsedShown)}
          style={[
            componentStyles.expandedContent,
            {paddingTop: compactHeight},
            styles?.expandedContent,
            expandedStyle,
          ]}
          testID={`${testID}-expanded`}
        >
          {expandedContent}
        </Animated.View>
      </Animated.View>
      <Animated.View
        {...hiddenWhen(!collapsedShown)}
        pointerEvents="none"
        style={[
          componentStyles.collapsedContent,
          {height: compactHeight},
          styles?.collapsedContent,
          collapsedStyle,
        ]}
        testID={`${testID}-collapsed`}
      >
        {collapsedContent}
      </Animated.View>
      <View
        pointerEvents="box-none"
        style={[
          componentStyles.navigation,
          {height: compactHeight},
          styles?.navigation,
        ]}
        testID={`${testID}-navigation`}
      >
        {children}
      </View>
    </View>
  );
}

const componentStyles = StyleSheet.create({
  collapsedContent: {
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
  },
  container: {
    left: 0,
    overflow: 'hidden',
    position: 'absolute',
    right: 0,
    top: 0,
    zIndex: 1,
  },
  expandedContent: {flex: 1},
  navigation: {
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
  },
  surface: {
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
  },
});
