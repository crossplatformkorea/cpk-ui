import React, {type ReactElement, type ReactNode} from 'react';
import {Text, View} from 'react-native';
import {css} from 'kstyled';

import type {
  CalendarMetrics,
  CalendarPalette,
  CalendarStyles,
  CalendarWeekday,
  WeekStart,
} from './types';

const ROW = css`
  flex-direction: row;
  align-items: center;
`;

const LABEL_CELL = css`
  flex: 1;
  align-items: center;
  justify-content: center;
`;

const LABEL_TEXT = css`
  text-align: center;
  font-weight: 500;
`;

const WEEK_NUMBER_SPACER = css`
  align-items: center;
  justify-content: center;
`;

export type CalendarWeekdayRowProps = {
  /** Seven precomputed labels, already rotated to start at `weekStart`. */
  weekdayLabels: readonly string[];
  /** The weekday of the first column: 0 is Sunday. */
  weekStart: WeekStart;
  /** The resolved colors; the row reads the weekday and weekend colors. */
  palette: CalendarPalette;
  /** The resolved sizes; the row reads its height and font size. */
  metrics: CalendarMetrics;
  /**
   * The `styles` prop of the calendar; the row reads `weekdayRow` and
   * `weekdayLabel`.
   */
  styles: CalendarStyles;
  /** The cap on font scaling for the labels. */
  maxFontSizeMultiplier: number;
  /** Leaves an empty cell above the week number column. */
  showWeekNumbers: boolean;
  /** Draws one label in place of the default text. */
  renderWeekdayLabel?: (ctx: {
    weekday: CalendarWeekday;
    label: string;
  }) => ReactNode;
  /**
   * The `testID` of the calendar. The row is `-weekday-row` after it and the
   * labels `-weekday-0` to `-weekday-6`.
   */
  testID: string;
};

/**
 * Hidden from assistive tech: every day cell already announces its weekday, so
 * reading "S M T W T F S" before the grid is pure noise. Web keeps the semantics.
 */
function CalendarWeekdayRowContainer({
  weekdayLabels,
  weekStart,
  palette,
  metrics,
  styles,
  maxFontSizeMultiplier,
  showWeekNumbers,
  renderWeekdayLabel,
  testID,
}: CalendarWeekdayRowProps): ReactElement {
  return (
    <View
      // Every day button names its weekday in full, so these short labels
      // are decoration. Row and column header roles would also be invalid
      // here, outside a grid.
      accessibilityElementsHidden
      aria-hidden
      importantForAccessibility="no-hide-descendants"
      style={[ROW, {height: metrics.weekdayRowHeight}, styles.weekdayRow]}
      testID={`${testID}-weekday-row`}
    >
      {showWeekNumbers ? (
        <View style={[WEEK_NUMBER_SPACER, {width: metrics.weekNumberWidth}]} />
      ) : null}

      {weekdayLabels.map((label, index) => {
        const weekday = (((weekStart + index) % 7) + 7) % 7;

        return (
          <View
            key={`calendar-weekday-${index}`}
            style={LABEL_CELL}
            testID={`${testID}-weekday-${index}`}
          >
            {renderWeekdayLabel ? (
              renderWeekdayLabel({weekday: weekday as CalendarWeekday, label})
            ) : (
              <Text
                maxFontSizeMultiplier={maxFontSizeMultiplier}
                numberOfLines={1}
                style={[
                  LABEL_TEXT,
                  {
                    color:
                      weekday === 0
                        ? palette.sundayText
                        : weekday === 6
                          ? palette.saturdayText
                          : palette.weekdayLabel,
                    fontSize: metrics.weekdayFontSize,
                  },
                  styles.weekdayLabel,
                ]}
              >
                {label}
              </Text>
            )}
          </View>
        );
      })}
    </View>
  );
}

export const CalendarWeekdayRow = React.memo(CalendarWeekdayRowContainer);

export default CalendarWeekdayRow;
