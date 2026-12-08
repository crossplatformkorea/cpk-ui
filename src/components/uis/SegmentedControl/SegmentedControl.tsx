import React, {useCallback, useMemo, useState, type ReactElement} from 'react';
import type {
  LayoutChangeEvent,
  StyleProp,
  TextStyle,
  ViewStyle,
} from 'react-native';
import {StyleSheet, TouchableOpacity, View} from 'react-native';
import {css} from 'kstyled';

import {useTheme} from '../../../providers/ThemeProvider';
import {Typography} from '../Typography/Typography';
import type {CpkTheme} from '../../../utils/theme';
import {isRTL} from '../../../utils/direction';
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
  /** The bordered row that holds the segments. */
  container?: StyleProp<ViewStyle>;
  /** Every segment. */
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
    /** The theme color that fills the selected segment. */
    color?: SegmentedControlColorType;
    /**
     * Padding of each segment, vertical by horizontal: `small` is 6 by 8,
     * `medium` 8 by 12 and `large` 12 by 16. A number gives 0.4 and 0.8 times
     * itself. The text size stays the same.
     */
    size?: SegmentedControlSizeType;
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
     * outer corners to match.
     */
    borderRadius?: number;
  };

// A segment with less room than this beside its padding shows no letter.
const MIN_LABEL_WIDTH = 4;

type SegmentSize = {
  /** The measured width of the segment, in points. */
  width: number;
  /** The measured height of the segment, in points. */
  height: number;
};

// Calculate styles based on theme and props
const calculateStyles = ({
  theme,
  color,
  size,
  borderRadius,
  styles,
}: {
  theme: CpkTheme;
  color: SegmentedControlColorType;
  size: SegmentedControlSizeType;
  borderRadius: number;
  styles?: Styles;
}) => {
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
        background-color: ${theme.bg.paper};
        border-top-color: ${theme.bg.disabled};
        border-bottom-color: ${theme.bg.disabled};
        border-left-color: ${theme.bg.disabled};
        border-right-color: ${theme.bg.disabled};
        border-width: 1px;
        border-radius: ${borderRadius}px;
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
    selectedSegment: [
      css`
        background-color: ${theme.button[color].bg};
      `,
      styles?.selectedSegment,
    ],
    text: [
      css`
        color: ${theme.text.basic};
      `,
      styles?.text,
    ],
    selectedText: [
      css`
        color: ${theme.button[color].text};
        font-weight: 600;
      `,
      styles?.selectedText,
    ],
  };
};

function SegmentedControlContainer<
  T extends string | number = string | number,
>({
  testID,
  values,
  selectedValue,
  onValueChange,
  color = 'primary',
  size = 'medium',
  disabled = false,
  accessibilityLabel,
  style,
  styles,
  borderRadius = 8,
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
        color,
        size,
        borderRadius,
        styles,
      }),
    [theme, color, size, borderRadius, styles],
  );

  // The segments share the width of the control equally, starting from
  // nothing. Where the control is only as wide as its content, as in a parent
  // that centers it, iOS and Android then leave a segment its padding and no
  // room for its label. A segment measured that narrow switches the control
  // to segments as wide as their content, which is what the web draws there.
  const [sizedByContent, setSizedByContent] = useState(false);
  const segmentPadding = useMemo(
    () => paddingOf(compositeStyles.segment).horizontal,
    [compositeStyles.segment],
  );

  const handleSegmentLayout = useCallback(
    (index: number, event: LayoutChangeEvent) => {
      const {width, height} = event.nativeEvent.layout;

      if (width - segmentPadding < MIN_LABEL_WIDTH) setSizedByContent(true);

      // The same object for an equal size, so that React does not render
      // again.
      setSizes((known) =>
        known[index]?.width === width && known[index]?.height === height
          ? known
          : {...known, [index]: {width, height}},
      );
    },
    [segmentPadding],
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
    const cornerRadius = Math.max(borderRadius - 1, 0);
    // `hitSlop` names physical sides, and the start is on the right in a
    // right-to-left layout.
    const rtl = isRTL();

    return values.map((item, index) => {
      const isSelected = selectedValue === item.value;
      const isFirst = index === 0;
      const isLast = index === values.length - 1;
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

      return (
        <TouchableOpacity
          key={`segment-${index}`}
          testID={`segment-${index}`}
          accessibilityLabel={
            item.accessibilityLabel ??
            (typeof item.text === 'string' ? item.text : undefined)
          }
          accessibilityRole="button"
          accessibilityState={{selected: isSelected}}
          aria-disabled={disabled}
          aria-pressed={isSelected}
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
            sizedByContent && baseStyles.sizedByContent,
            isSelected && compositeStyles.selectedSegment,
            {
              borderTopLeftRadius: isFirst ? cornerRadius : 0,
              borderBottomLeftRadius: isFirst ? cornerRadius : 0,
              borderTopRightRadius: isLast ? cornerRadius : 0,
              borderBottomRightRadius: isLast ? cornerRadius : 0,
              borderRightWidth: isLast ? 0 : 1,
              borderRightColor: theme.bg.disabled,
            },
          ]}
        >
          {before || after ? (
            // The overhang is inside the widened view, so that it reaches
            // above and below the whole of it.
            <View
              aria-hidden
              style={[baseStyles.edgeTarget, {start: -before, end: -after}]}
              testID="segment-edge-target"
            >
              {overhang}
            </View>
          ) : (
            overhang
          )}
          {typeof item.text === 'string' ? (
            <Typography.Body2
              // A label too long for its segment ends in an ellipsis. On two
              // lines it would break inside a word.
              numberOfLines={1}
              style={[
                compositeStyles.text,
                isSelected && compositeStyles.selectedText,
              ]}
            >
              {item.text}
            </Typography.Body2>
          ) : (
            item.text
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
    sizedByContent,
    sizes,
    compositeStyles,
    borderRadius,
    theme.bg.disabled,
  ]);

  // Neither view clips its overflow, which would cut the web touch target
  // off. On iOS and Android the row bounds the touches of its segments: slop
  // on these views would lift that, but it would also take touches beside
  // the segments and do nothing with them.
  return (
    <View
      style={[disabled && baseStyles.disabled, style]}
      testID={testID}
      // A label needs a role to be valid on the web.
      {...(accessibilityLabel
        ? {accessibilityLabel, role: 'group' as const}
        : null)}
    >
      <View style={[compositeStyles.wrapper, compositeStyles.container]}>
        {segments}
      </View>
    </View>
  );
}

const baseStyles = StyleSheet.create({
  disabled: {
    opacity: DISABLED_OPACITY,
  },
  // `flex: 0` first: while `flex` is above 0, React Native starts a view from
  // nothing whatever its `flexBasis` says.
  sizedByContent: {
    flex: 0,
    flexBasis: 'auto',
    flexGrow: 1,
    flexShrink: 1,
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
