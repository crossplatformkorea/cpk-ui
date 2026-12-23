import React, {useCallback, useMemo, useState, type ReactElement} from 'react';
import type {
  LayoutChangeEvent,
  StyleProp,
  TextStyle,
  ViewStyle,
} from 'react-native';
import {Platform, StyleSheet, TouchableOpacity, View} from 'react-native';
import {css} from 'kstyled';

import {useLayoutDirection} from '../../../hooks/useLayoutDirection';
import {inlineEnd, inlineStart} from '../../../utils/direction';
import {useSizedByContent} from '../../../hooks/useSizedByContent';
import {useTheme} from '../../../providers/ThemeProvider';
import {Typography} from '../Typography/Typography';
import type {CpkTheme} from '../../../utils/theme';
import {pressOnSpace, type KeyEventLike} from '../../../utils/keyboard';
import {
  MIN_TOUCH_TARGET,
  touchTargetSlop,
  TouchTargetOverhang,
} from '../../../utils/touchTarget';
import {DISABLED_OPACITY} from '../../../utils/disabled';
import {paddingOf} from '../../../utils/padding';

export type SegmentedControlSizeType = 'small' | 'medium' | 'large' | number;
export type SegmentedControlColorType =
  'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'info' | 'light';
export type SegmentedControlVariantType = 'outlined' | 'capsule';
export type SegmentedControlRoleType = 'group' | 'tablist';

export type SegmentedControlColors = {
  /** The surface behind the segments. */
  track?: string;
  /** The fill of the selected segment. Set `selectedText` with it. */
  selected?: string;
  /** The text of the selected segment. */
  selectedText?: string;
  /** The text of the other segments. */
  text?: string;
};

export type SegmentedControlItem<T extends string | number = string | number> =
  {
    /**
     * What `onValueChange` reports when this segment is pressed, and what
     * `selectedValue` is compared with.
     */
    value: T;
    /**
     * What the segment shows. A string is also the name assistive technology
     * reads. An element is drawn as given, without the text styles, and gives
     * the segment no name, so set `accessibilityLabel` with it.
     */
    text: string | ReactElement;
    /**
     * Names the segment for assistive technology. Without it the name is the
     * `text` when that is a string. Set it whenever `text` is an element.
     */
    accessibilityLabel?: string;
  };

type Styles = {
  /** The row that holds the segments: bordered, or the track of a capsule. */
  container?: StyleProp<ViewStyle>;
  /**
   * Every segment. In the `capsule` variant it is the capsule drawn inside
   * the segment, which is shorter than the track.
   */
  segment?: StyleProp<ViewStyle>;
  /** The selected segment, on top of `segment`. */
  selectedSegment?: StyleProp<ViewStyle>;
  /** The text of every segment whose `text` is a string. */
  text?: StyleProp<TextStyle>;
  /** The text of the selected segment, on top of `text`. */
  selectedText?: StyleProp<TextStyle>;
};

export type SegmentedControlProps<T extends string | number = string | number> =
  {
    /**
     * Identifies the outer view in tests. The segments are always `segment-0`,
     * `segment-1` and so on.
     */
    testID?: string;
    /**
     * The segments, in order. They share the width of the control equally;
     * in a parent that does not stretch the control, each is as wide as its
     * label. A text label stays on one line and ends in an ellipsis when it
     * does not fit. Keep each segment at least 44 points wide where you can:
     * only the first and the last segment can take presses outside the row.
     */
    values: SegmentedControlItem<T>[];
    /**
     * The `value` of the selected segment. Keep it in state and update it in
     * `onValueChange`. When it matches no segment, none is highlighted.
     */
    selectedValue: T;
    /**
     * Called with the `value` of the segment the user pressed, including when
     * it is already selected.
     */
    onValueChange?: (value: T) => void;
    /**
     * `outlined` is a bordered row whose selected segment is filled from edge
     * to edge. `capsule` is a rounded track of a fixed height, on which the
     * selected segment is a shorter capsule of its own, for a compact filter
     * above a list.
     */
    variant?: SegmentedControlVariantType;
    /** The theme color that fills the selected segment. */
    color?: SegmentedControlColorType;
    /**
     * Colors of single parts, over those of the theme and of `color`: `track`,
     * `selected`, `selectedText` and `text`. Use it for a color that is data,
     * such as the color of the list being filtered.
     */
    colors?: SegmentedControlColors;
    /**
     * `outlined`: padding of each segment, vertical by horizontal: `small` is
     * 6 by 8, `medium` 8 by 12 and `large` 12 by 16. A number gives 0.4 and
     * 0.8 times itself. `capsule`: height of the track, with a capsule 8
     * points shorter: `small` is 36, `medium` 44 and `large` 52, and a number
     * is the height itself. The text size stays the same.
     */
    size?: SegmentedControlSizeType;
    /**
     * How far the text of a segment grows with the text size of the system:
     * 1.25 stops at 125%. `capsule` has a fixed height and defaults to 1.25;
     * `outlined` grows with its text and has no limit.
     */
    maxFontSizeMultiplier?: number;
    /**
     * What the control is to assistive technology. `group`, the default:
     * buttons, in a group when there is an `accessibilityLabel`. `tablist`:
     * tabs in a tab list, for a control that switches the content below it.
     */
    role?: SegmentedControlRoleType;
    /**
     * Stops every segment from being pressed and dims the control. The
     * selected segment stays highlighted.
     */
    disabled?: boolean;
    /**
     * Says what is being chosen, for assistive technology. With it the outer
     * view is a `group` that has this name. The segments stay buttons.
     */
    accessibilityLabel?: string;
    /** Style of the outer view. An `opacity` here replaces the disabled one. */
    style?: StyleProp<ViewStyle>;
    /**
     * Styles for each part: `container`, `segment`, `selectedSegment`, `text`
     * and `selectedText`.
     */
    styles?: Styles;
    /**
     * Corner radius of the control. The first and last segments round their
     * outer corners to match. It is 8 by default; a `capsule` is fully
     * rounded by default, and its inner capsule follows the track.
     */
    borderRadius?: number;
  };

type SegmentSize = {
  /** The measured width of the segment, in points. */
  width: number;
  /** The measured height of the segment, in points. */
  height: number;
};

/** How much shorter than its track a capsule is, in points. */
const CAPSULE_INSET = 8;

const capsuleTrackHeight = (size: SegmentedControlSizeType): number =>
  typeof size === 'number'
    ? size
    : size === 'large'
      ? 52
      : size === 'small'
        ? 36
        : 44;

// Calculate styles based on theme and props
const calculateStyles = ({
  theme,
  variant,
  color,
  colors,
  size,
  borderRadius,
  styles,
}: {
  theme: CpkTheme;
  variant: SegmentedControlVariantType;
  color: SegmentedControlColorType;
  colors?: SegmentedControlColors;
  size: SegmentedControlSizeType;
  borderRadius?: number;
  styles?: Styles;
}) => {
  const selectedSegment = [
    {backgroundColor: colors?.selected ?? theme.button[color].bg},
    styles?.selectedSegment,
  ];
  const selectedText = [
    css`
      color: ${colors?.selectedText ?? theme.button[color].text};
      font-weight: 600;
    `,
    styles?.selectedText,
  ];

  if (variant === 'capsule') {
    const height = capsuleTrackHeight(size);
    const capsuleHeight = Math.max(height - CAPSULE_INSET, 0);
    const radius = borderRadius ?? height / 2;

    return {
      wrapper: [
        baseStyles.track,
        {
          backgroundColor: colors?.track ?? theme.bg.paper,
          borderRadius: radius,
          height,
        },
      ],
      container: styles?.container,
      segment: [baseStyles.capsuleSegment, {minHeight: height}],
      capsule: [
        baseStyles.capsule,
        {
          borderRadius: Math.max(radius - CAPSULE_INSET / 2, 0),
          height: capsuleHeight,
        },
        styles?.segment,
      ],
      selectedSegment,
      text: [{color: colors?.text ?? theme.text.label}, styles?.text],
      selectedText,
    };
  }

  const padding =
    typeof size === 'number'
      ? `${size * 0.4}px ${size * 0.8}px`
      : size === 'large'
        ? '12px 16px'
        : size === 'small'
          ? '6px 8px'
          : '8px 12px';

  return {
    wrapper: [
      css`
        flex-direction: row;
        background-color: ${colors?.track ?? theme.bg.paper};
        border-top-color: ${theme.bg.disabled};
        border-bottom-color: ${theme.bg.disabled};
        border-left-color: ${theme.bg.disabled};
        border-right-color: ${theme.bg.disabled};
        border-width: 1px;
        border-radius: ${borderRadius ?? 8}px;
      `,
    ],
    container: styles?.container,
    segment: [
      css`
        flex: 1;
        align-items: center;
        justify-content: center;
        padding: ${padding};
        background-color: transparent;
      `,
      styles?.segment,
    ],
    capsule: undefined,
    selectedSegment,
    text: [{color: colors?.text ?? theme.text.basic}, styles?.text],
    selectedText,
  };
};

function SegmentedControlContainer<
  T extends string | number = string | number,
>({
  testID,
  values,
  selectedValue,
  onValueChange,
  variant = 'outlined',
  color = 'primary',
  colors,
  size = 'medium',
  maxFontSizeMultiplier,
  role = 'group',
  disabled = false,
  accessibilityLabel,
  style,
  styles,
  borderRadius,
}: SegmentedControlProps<T>): ReactElement {
  const {theme} = useTheme();
  // `styles.segment` and `styles.selectedSegment` can give segments different
  // sizes, so each one is measured, by its place in the row.
  const [sizes, setSizes] = useState<Readonly<Record<number, SegmentSize>>>({});

  // Memoize styles calculation
  const compositeStyles = useMemo(
    () =>
      calculateStyles({
        theme,
        variant,
        color,
        colors,
        size,
        borderRadius,
        styles,
      }),
    [theme, variant, color, colors, size, borderRadius, styles],
  );

  // `hitSlop` names physical sides, and the start is on the right in a
  // right-to-left layout.
  const [rtl, onLayout] = useLayoutDirection();
  // Native swaps the left and right sides of a border there by itself. The web
  // does not, and would round and divide the segments on the wrong side.
  const mirrored = rtl && Platform.OS === 'web';

  const isCapsule = variant === 'capsule';
  const isTabList = role === 'tablist';
  // A capsule cannot grow with its text, so the text stops growing.
  const fontScaleLimit =
    maxFontSizeMultiplier ?? (isCapsule ? 1.25 : undefined);

  // Set once a segment is measured with no room for its label.
  const [sizedByContentStyle, reportLabelRoom] = useSizedByContent();
  const segmentPadding = useMemo(
    () =>
      paddingOf(compositeStyles.segment).horizontal +
      (compositeStyles.capsule
        ? paddingOf(compositeStyles.capsule).horizontal
        : 0),
    [compositeStyles.segment, compositeStyles.capsule],
  );

  const handleSegmentLayout = useCallback(
    (index: number, event: LayoutChangeEvent) => {
      const {width, height} = event.nativeEvent.layout;

      reportLabelRoom(width - segmentPadding);

      // The same object for an equal size, so that React does not render
      // again.
      setSizes((known) =>
        known[index]?.width === width && known[index]?.height === height
          ? known
          : {...known, [index]: {width, height}},
      );
    },
    [reportLabelRoom, segmentPadding],
  );

  // Memoize segment press handler
  const handlePress = useCallback(
    (value: T) => {
      if (!disabled) {
        onValueChange?.(value);
      }
    },
    [disabled, onValueChange],
  );

  // Memoize segments rendering
  const segments = useMemo(() => {
    const cornerRadius = Math.max((borderRadius ?? 8) - 1, 0);
    const TextOfSegment = isCapsule ? Typography.Body3 : Typography.Body2;

    return values.map((item, index) => {
      const isSelected = selectedValue === item.value;
      const isFirst = index === 0;
      const isLast = index === values.length - 1;
      const isLeftmost = mirrored ? isLast : isFirst;
      const isRightmost = mirrored ? isFirst : isLast;
      const size = sizes[index];
      // What a segment under 44 points tall takes above and below itself.
      const vertical = touchTargetSlop({height: size?.height})?.top ?? 0;
      // A segment under 44 points wide is extended away from its neighbors
      // only: the first one before the row, the last one after it. Beside a
      // neighbor it would take that segment's touches.
      const missingWidth = Math.max(
        0,
        MIN_TOUCH_TARGET - (size?.width ?? MIN_TOUCH_TARGET),
      );
      const outside = isFirst && isLast ? missingWidth / 2 : missingWidth;
      const before = isFirst ? outside : 0;
      const after = isLast ? outside : 0;
      const overhang = <TouchTargetOverhang height={size?.height} />;

      const label =
        typeof item.text === 'string' ? (
          <TextOfSegment
            // A label too long for its segment ends in an ellipsis. On two
            // lines it would break inside a word.
            maxFontSizeMultiplier={fontScaleLimit}
            numberOfLines={1}
            style={[
              compositeStyles.text,
              isSelected && compositeStyles.selectedText,
            ]}
          >
            {item.text}
          </TextOfSegment>
        ) : (
          item.text
        );

      return (
        <TouchableOpacity
          key={`segment-${index}`}
          testID={`segment-${index}`}
          accessibilityLabel={
            item.accessibilityLabel ??
            (typeof item.text === 'string' ? item.text : undefined)
          }
          accessibilityRole={isTabList ? 'tab' : 'button'}
          accessibilityState={{selected: isSelected}}
          aria-disabled={disabled}
          // A tab is selected; a button is pressed.
          {...(isTabList
            ? {'aria-selected': isSelected}
            : {'aria-pressed': isSelected})}
          activeOpacity={0.7}
          disabled={disabled}
          hitSlop={
            vertical || before || after
              ? {
                  top: vertical,
                  bottom: vertical,
                  left: rtl ? after : before,
                  right: rtl ? before : after,
                }
              : undefined
          }
          onLayout={(event) => handleSegmentLayout(index, event)}
          onPress={() => handlePress(item.value)}
          style={[
            compositeStyles.segment,
            sizedByContentStyle,
            !isCapsule && isSelected && compositeStyles.selectedSegment,
            !isCapsule && {
              borderTopLeftRadius: isLeftmost ? cornerRadius : 0,
              borderBottomLeftRadius: isLeftmost ? cornerRadius : 0,
              borderTopRightRadius: isRightmost ? cornerRadius : 0,
              borderBottomRightRadius: isRightmost ? cornerRadius : 0,
              ...(mirrored
                ? {
                    borderLeftWidth: isLast ? 0 : 1,
                    borderLeftColor: theme.bg.disabled,
                  }
                : {
                    borderRightWidth: isLast ? 0 : 1,
                    borderRightColor: theme.bg.disabled,
                  }),
            },
          ]}
        >
          {before || after ? (
            // The overhang is inside the widened view, so that it reaches
            // above and below the whole of it.
            <View
              aria-hidden
              style={[
                baseStyles.edgeTarget,
                inlineStart(-before, rtl),
                inlineEnd(-after, rtl),
              ]}
              testID="segment-edge-target"
            >
              {overhang}
            </View>
          ) : (
            overhang
          )}
          {isCapsule ? (
            <View
              style={[
                compositeStyles.capsule,
                isSelected && compositeStyles.selectedSegment,
              ]}
              testID={`segment-capsule-${index}`}
            >
              {label}
            </View>
          ) : (
            label
          )}
        </TouchableOpacity>
      );
    });
  }, [
    values,
    selectedValue,
    disabled,
    handlePress,
    handleSegmentLayout,
    sizedByContentStyle,
    sizes,
    compositeStyles,
    borderRadius,
    fontScaleLimit,
    isCapsule,
    isTabList,
    mirrored,
    rtl,
    theme.bg.disabled,
  ]);

  // Neither view clips its overflow, which would cut the web touch target
  // off. On iOS and Android the row bounds the touches of its segments: slop
  // on these views would lift that, but it would also take touches beside
  // the segments and do nothing with them.
  return (
    <View
      onLayout={onLayout}
      style={[disabled && baseStyles.disabled, style]}
      testID={testID}
      // react-native-web presses a button with Space, but not a tab.
      {...(Platform.OS === 'web' && isTabList && !disabled
        ? {onKeyDown: pressTabOnSpace}
        : null)}
      // A label needs a role to be valid on the web.
      {...(isTabList
        ? {accessibilityLabel, role: 'tablist' as const}
        : accessibilityLabel
          ? {accessibilityLabel, role: 'group' as const}
          : null)}
    >
      <View style={[compositeStyles.wrapper, compositeStyles.container]}>
        {segments}
      </View>
    </View>
  );
}

type WebElement = {
  click?: () => void;
  getAttribute?: (name: string) => string | null;
};

/**
 * Presses the focused tab. It runs on the row of tabs, because the touchable of
 * react-native-web replaces an `onKeyDown` of the tab itself.
 */
const pressTabOnSpace = (event: KeyEventLike & {target?: unknown}): void => {
  const target = event.target as WebElement | undefined;

  if (target?.getAttribute?.('role') === 'tab') {
    pressOnSpace(true, () => target.click?.()).onKeyDown?.(event);
  }
};

const baseStyles = StyleSheet.create({
  disabled: {
    opacity: DISABLED_OPACITY,
  },
  track: {
    alignItems: 'center',
    columnGap: 2,
    flexDirection: 'row',
    paddingHorizontal: 4,
  },
  // As tall as the track, so that the whole of it takes the press.
  capsuleSegment: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  capsule: {
    alignItems: 'center',
    alignSelf: 'stretch',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  // As tall as the segment and wider than it. A touch on it is a touch on
  // the segment.
  edgeTarget: {
    position: 'absolute',
    top: 0,
    bottom: 0,
  },
});

// Export memoized component for better performance
// `memo` would fix the type parameter; the cast keeps the component generic.
export const SegmentedControl = React.memo(
  SegmentedControlContainer,
) as typeof SegmentedControlContainer;

export default SegmentedControl;
