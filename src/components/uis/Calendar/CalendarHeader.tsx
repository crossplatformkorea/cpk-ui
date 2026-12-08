import React, {type ReactElement, type ReactNode} from 'react';
import {Text, View} from 'react-native';
import {css} from 'kstyled';

import {Icon} from '../Icon/Icon';
import {IconButton} from '../IconButton/IconButton';
import type {
  CalendarHeaderContext,
  CalendarLabels,
  CalendarMetrics,
  CalendarPalette,
  CalendarStyles,
  CalendarViewMode,
} from './types';

const HEADER = css`
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
`;

const TITLE = css`
  flex: 1;
  text-align: center;
  font-weight: 600;
`;

const NAV_BUTTON = css`
  background-color: transparent;
  border-color: transparent;
  padding: 4px;
`;

const SPACER = css`
  width: 40px;
`;

export type CalendarHeaderProps = {
  /**
   * The formatted title of the page. It is a header and a polite live region.
   */
  title: string;
  /** Chooses between the month and the week names of the two buttons. */
  mode: CalendarViewMode;
  /** The resolved colors; the header reads `headerText` and `navIcon`. */
  palette: CalendarPalette;
  /**
   * The resolved sizes; the header reads `headerHeight` and `headerFontSize`.
   */
  metrics: CalendarMetrics;
  /** The accessible names of the previous and next buttons. */
  labels: Required<CalendarLabels>;
  /**
   * The `styles` prop of the calendar; the header reads `header` and
   * `headerTitle`.
   */
  styles: CalendarStyles;
  /** The cap on font scaling for the title. */
  maxFontSizeMultiplier: number;
  /** Draws the two buttons. Without them a spacer keeps the title centered. */
  showNavigationButtons: boolean;
  /** Enables the previous button. */
  canGoPrevious: boolean;
  /** Enables the next button. */
  canGoNext: boolean;
  /** Called when the previous button is pressed. */
  onPrevious: () => void;
  /** Called when the next button is pressed. */
  onNext: () => void;
  /** Replaces everything the header draws. */
  renderHeader?: (ctx: CalendarHeaderContext) => ReactNode;
  /** What `renderHeader` receives. */
  headerContext: CalendarHeaderContext;
};

function CalendarHeaderContainer({
  title,
  mode,
  palette,
  metrics,
  labels,
  styles,
  maxFontSizeMultiplier,
  showNavigationButtons,
  canGoPrevious,
  canGoNext,
  onPrevious,
  onNext,
  renderHeader,
  headerContext,
}: CalendarHeaderProps): ReactElement {
  if (renderHeader) {
    return <View testID="calendar-header">{renderHeader(headerContext)}</View>;
  }

  const iconSize = Math.round(metrics.headerFontSize * 1.1);
  const previousLabel =
    mode === 'week' ? labels.previousWeek : labels.previousMonth;
  const nextLabel = mode === 'week' ? labels.nextWeek : labels.nextMonth;

  return (
    <View
      style={[HEADER, {height: metrics.headerHeight}, styles.header]}
      testID="calendar-header"
    >
      {showNavigationButtons ? (
        <IconButton
          accessibilityLabel={previousLabel}
          disabled={!canGoPrevious}
          iconElement={
            <Icon color={palette.navIcon} name="CaretLeft" size={iconSize} />
          }
          onPress={onPrevious}
          size={iconSize}
          styles={{container: NAV_BUTTON, disabled: NAV_BUTTON}}
          testID="calendar-prev"
          type="text"
        />
      ) : (
        <View style={SPACER} />
      )}

      <Text
        accessibilityLiveRegion="polite"
        accessibilityRole="header"
        maxFontSizeMultiplier={maxFontSizeMultiplier}
        numberOfLines={1}
        style={[
          TITLE,
          {color: palette.headerText, fontSize: metrics.headerFontSize},
          styles.headerTitle,
        ]}
        testID="calendar-header-title"
      >
        {title}
      </Text>

      {showNavigationButtons ? (
        <IconButton
          accessibilityLabel={nextLabel}
          disabled={!canGoNext}
          iconElement={
            <Icon color={palette.navIcon} name="CaretRight" size={iconSize} />
          }
          onPress={onNext}
          size={iconSize}
          styles={{container: NAV_BUTTON, disabled: NAV_BUTTON}}
          testID="calendar-next"
          type="text"
        />
      ) : (
        <View style={SPACER} />
      )}
    </View>
  );
}

export const CalendarHeader = React.memo(CalendarHeaderContainer);

export default CalendarHeader;
