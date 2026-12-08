import React, {useCallback, useMemo, type ReactElement} from 'react';
import type {StyleProp, TextStyle, ViewStyle} from 'react-native';
import {TouchableOpacity} from 'react-native';
import {styled, css} from 'kstyled';

import {useTheme} from '../../../providers/ThemeProvider';
import {Typography} from '../Typography/Typography';
import type {CpkTheme} from '../../../utils/theme';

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
     * reads. An element is drawn as given, without the text styles, and the
     * component gives the segment no name of its own.
     */
    text: string | ReactElement;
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
    /** The segments, in order. They share the width of the control equally. */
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
     * Stops every segment from being pressed. The control looks the same, and
     * the selected segment stays highlighted.
     */
    disabled?: boolean;
    /** Style of the outer view. */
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

const Container = styled.View`
  overflow: hidden;
`;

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
        : size === 'medium'
          ? '8px 12px'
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
  style,
  styles,
  borderRadius = 8,
}: SegmentedControlProps<T>): ReactElement {
  const {theme} = useTheme();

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

    return values.map((item, index) => {
      const isSelected = selectedValue === item.value;
      const isFirst = index === 0;
      const isLast = index === values.length - 1;

      return (
        <TouchableOpacity
          key={`segment-${index}`}
          testID={`segment-${index}`}
          accessibilityLabel={
            typeof item.text === 'string' ? item.text : undefined
          }
          accessibilityRole="button"
          accessibilityState={{selected: isSelected}}
          aria-disabled={disabled}
          aria-pressed={isSelected}
          activeOpacity={0.7}
          disabled={disabled}
          onPress={() => handlePress(item.value)}
          style={[
            compositeStyles.segment,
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
          {typeof item.text === 'string' ? (
            <Typography.Body2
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
    compositeStyles,
    borderRadius,
    theme.bg.disabled,
  ]);

  return (
    <Container style={style} testID={testID}>
      <Container style={[compositeStyles.wrapper, compositeStyles.container]}>
        {segments}
      </Container>
    </Container>
  );
}

// Export memoized component for better performance
// `memo` would fix the type parameter; the cast keeps the component generic.
export const SegmentedControl = React.memo(
  SegmentedControlContainer,
) as typeof SegmentedControlContainer;

export default SegmentedControl;
