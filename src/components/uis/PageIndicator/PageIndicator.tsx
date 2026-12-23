import React, {useMemo, type ReactElement} from 'react';
import {StyleSheet, View, type StyleProp, type ViewStyle} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  type SharedValue,
} from 'react-native-reanimated';

import {useTheme} from '../../../providers/ThemeProvider';
import {inlineStart} from '../../../utils/direction';
import {useLayoutDirection} from '../../../hooks/useLayoutDirection';

type DotStyle = Pick<
  ViewStyle,
  'backgroundColor' | 'borderColor' | 'borderWidth'
>;

export interface PageIndicatorProps {
  /**
   * Zero-based, continuous pager position: 0.5 is halfway between the first
   * and the second page. Drive it from a UI scroll worklet, and the pill
   * follows the finger. A value before the first page or after the last is
   * held at that page.
   */
  progress: SharedValue<number>;
  /** How many pages there are. Each gets a dot; with 0 nothing is rendered. */
  count: number;
  /**
   * The zero-based page the pager has settled on. Assistive technology reads
   * the nearest whole page, counted from 1, as the value, and the pill sits
   * on it under reduced motion.
   */
  currentIndex: number;
  /** Names the indicator for assistive technology: "Onboarding page". */
  accessibilityLabel?: string;
  /**
   * Words the value for assistive technology from the page, counted from 1,
   * and the number of pages. The default reads "2 / 5". Pass a translated
   * sentence, such as "Page 2 of 5". It is not called while `count` is 0.
   */
  formatAccessibilityValue?: (page: number, count: number) => string;
  /**
   * `true` moves the pill to `currentIndex` in one step, without following
   * `progress`. `false` follows `progress` even when the system asks for
   * reduced motion. Leave it out to follow the system setting.
   */
  reducedMotion?: boolean;
  /**
   * Style of the view around the dots. The dots sit at its start edge; center
   * them with `alignSelf: 'center'`.
   */
  style?: StyleProp<ViewStyle>;
  /**
   * Colors and border for each part: `activeDot` and `inactiveDot`. Their
   * size and spacing are fixed.
   */
  styles?: {
    /** The pill on the current page. It is the theme's primary color. */
    activeDot?: DotStyle;
    /** The dot of every page, under the pill. */
    inactiveDot?: DotStyle;
  };
  /**
   * Identifies the indicator in tests. The pill derives its own from it:
   * `page-indicator-active`.
   */
  testID?: string;
}

/**
 * The pill's horizontal offset in points for a pager position: 28 points for
 * each page, held between the first page and the last. It is a worklet.
 */
export function pageIndicatorOffset(progress: number, count: number): number {
  'worklet';
  const bounded = Number.isFinite(progress) ? progress : 0;
  return Math.max(0, Math.min(Math.max(0, count - 1), bounded)) * 28;
}

const defaultAccessibilityValue = (page: number, count: number): string =>
  `${page} / ${count}`;

/** One pill follows the pager itself, with no second timing animation. */
export function PageIndicator({
  progress,
  count,
  currentIndex,
  accessibilityLabel,
  formatAccessibilityValue = defaultAccessibilityValue,
  reducedMotion,
  style,
  styles,
  testID = 'page-indicator',
}: PageIndicatorProps): ReactElement | null {
  const {theme} = useTheme();
  const systemReducedMotion = useReducedMotion();
  const reduce = reducedMotion ?? systemReducedMotion;
  const pageCount = Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0;
  const selected = pageIndicatorOffset(currentIndex, pageCount) / 28;
  // A whole page from 1 to the count. `selected` is already held in range.
  const page = Math.round(selected) + 1;
  // With a text, a screen reader reads it in place of a percentage. An empty
  // pager renders nothing and has no page to word, so the formatter, which
  // may look the page up, is not called for it.
  const valueText =
    pageCount === 0 ? '' : formatAccessibilityValue(page, pageCount);
  const slots = useMemo(
    () => Array.from({length: pageCount}, (_, i) => i),
    [pageCount],
  );
  const inactiveStyle = useMemo(
    () => [
      layout.dot,
      // The outline is all there is to a dot, so it needs more contrast than
      // the border around a panel.
      {backgroundColor: theme.bg.basic, borderColor: theme.text.placeholder},
      styles?.inactiveDot,
    ],
    [theme.bg.basic, theme.text.placeholder, styles?.inactiveDot],
  );
  // The direction at the indicator itself: on the web a subtree can have its
  // own, and it can change while the indicator is mounted.
  const [rtl, onLayout] = useLayoutDirection();
  const activeStyle = useMemo(
    () => [
      layout.active,
      // On the first dot, on either side.
      inlineStart(0, rtl),
      {backgroundColor: theme.role.primary},
      styles?.activeDot,
    ],
    [rtl, theme.role.primary, styles?.activeDot],
  );
  // The first dot is on the right in a right-to-left layout. A translation
  // is not mirrored with the layout, so there the later pages are toward
  // the left.
  const direction = rtl ? -1 : 1;
  const motionStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateX:
          direction *
          pageIndicatorOffset(reduce ? selected : progress.get(), pageCount),
      },
    ],
  }));
  if (pageCount === 0) return null;

  return (
    <View
      accessible
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="progressbar"
      accessibilityValue={{
        min: 1,
        max: pageCount,
        now: page,
        text: valueText,
      }}
      aria-label={accessibilityLabel}
      aria-valuemin={1}
      aria-valuemax={pageCount}
      aria-valuenow={page}
      aria-valuetext={valueText}
      onLayout={onLayout}
      pointerEvents="none"
      style={style}
      testID={testID}
    >
      <View style={layout.track}>
        {slots.map((slot) => (
          <View key={slot} style={layout.slot}>
            <View style={inactiveStyle} />
          </View>
        ))}
        <Animated.View
          style={[activeStyle, motionStyle]}
          testID={`${testID}-active`}
        />
      </View>
    </View>
  );
}

const layout = StyleSheet.create({
  track: {
    flexDirection: 'row',
    gap: 8,
    position: 'relative',
    alignSelf: 'flex-start',
  },
  slot: {alignItems: 'center', height: 8, width: 20},
  dot: {borderRadius: 4, borderWidth: 1, height: 8, width: 8},
  active: {
    borderRadius: 4,
    height: 8,
    width: 20,
    position: 'absolute',
    top: 0,
  },
});
