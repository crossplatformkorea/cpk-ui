import React, {type ReactElement, type ReactNode} from 'react';
import {Platform, Text, View} from 'react-native';
import {css} from 'kstyled';

import {useLayoutDirection} from '../../../hooks/useLayoutDirection';
import {
  MIN_TOUCH_TARGET,
  touchTargetSlop,
  TouchTargetOverhang,
} from '../../../utils/touchTarget';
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

/** The `padding` of `NAV_BUTTON`, on each side of the arrow. */
const NAV_PADDING = 4;

export type CalendarHeaderProps = {
  /**
   * The formatted title of the page. It is a header, and on the web a polite
   * live region.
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
  /** Called for every key pressed in the header, a custom one included. */
  onKeyDown?: () => void;
  /** Called when the previous button is pressed. */
  onPrevious: () => void;
  /** Called when the next button is pressed. */
  onNext: () => void;
  /** Replaces everything the header draws. */
  renderHeader?: (ctx: CalendarHeaderContext) => ReactNode;
  /** What `renderHeader` receives. */
  headerContext: CalendarHeaderContext;
  /**
   * The `testID` of the calendar. The header is `-header` after it, the title
   * `-header-title` and the two buttons `-prev` and `-next`.
   */
  testID: string;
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
  onKeyDown,
  onPrevious,
  onNext,
  renderHeader,
  headerContext,
  testID,
}: CalendarHeaderProps): ReactElement {
  // The arrows point the way the page turns. In a right-to-left layout the
  // previous page is to the right, where its button sits.
  const [rtl, onLayout] = useLayoutDirection();

  if (renderHeader) {
    return (
      <View onKeyDown={onKeyDown} testID={`${testID}-header`}>
        {renderHeader(headerContext)}
      </View>
    );
  }

  const iconSize = Math.round(metrics.headerFontSize * 1.1);
  // The arrows are drawn smaller than a 44 point target, so each takes
  // touches around itself: a hit slop on native, an overhang on the web.
  const navSide = iconSize + NAV_PADDING * 2;
  const navSlop = touchTargetSlop({width: navSide, height: navSide});
  const navTarget = <TouchTargetOverhang height={navSide} width={navSide} />;
  // A hit slop does not reach past the view around the pressable, and the
  // button's own hugs it. That view is grown to the target, then pulled back
  // by the same amount on every side, so the arrow stays where it was drawn.
  const navFrame = {
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    margin: -Math.max(0, (MIN_TOUCH_TARGET - navSide) / 2),
    minHeight: MIN_TOUCH_TARGET,
    minWidth: MIN_TOUCH_TARGET,
  };
  const previousLabel =
    mode === 'week' ? labels.previousWeek : labels.previousMonth;
  const nextLabel = mode === 'week' ? labels.nextWeek : labels.nextMonth;

  return (
    <View
      onKeyDown={onKeyDown}
      onLayout={onLayout}
      style={[HEADER, {height: metrics.headerHeight}, styles.header]}
      testID={`${testID}-header`}
    >
      {showNavigationButtons ? (
        <IconButton
          accessibilityLabel={previousLabel}
          disabled={!canGoPrevious}
          iconElement={
            <>
              <Icon
                color={palette.navIcon}
                name={rtl ? 'CaretRight' : 'CaretLeft'}
                size={iconSize}
              />
              {navTarget}
            </>
          }
          onPress={onPrevious}
          size={iconSize}
          style={navFrame}
          styles={{container: NAV_BUTTON, disabled: NAV_BUTTON}}
          testID={`${testID}-prev`}
          touchableHighlightProps={{hitSlop: navSlop}}
          type="text"
        />
      ) : (
        <View style={SPACER} />
      )}

      <Text
        // One announcement per page turn. The web has no announcement call,
        // so the title is a live region there. iOS and Android are told by
        // the calendar, in the words of `labels.pageAnnouncement`.
        {...(Platform.OS === 'web'
          ? {accessibilityLiveRegion: 'polite' as const}
          : null)}
        accessibilityRole="header"
        maxFontSizeMultiplier={maxFontSizeMultiplier}
        numberOfLines={1}
        style={[
          TITLE,
          {color: palette.headerText, fontSize: metrics.headerFontSize},
          styles.headerTitle,
        ]}
        testID={`${testID}-header-title`}
      >
        {title}
      </Text>

      {showNavigationButtons ? (
        <IconButton
          accessibilityLabel={nextLabel}
          disabled={!canGoNext}
          iconElement={
            <>
              <Icon
                color={palette.navIcon}
                name={rtl ? 'CaretLeft' : 'CaretRight'}
                size={iconSize}
              />
              {navTarget}
            </>
          }
          onPress={onNext}
          size={iconSize}
          style={navFrame}
          styles={{container: NAV_BUTTON, disabled: NAV_BUTTON}}
          testID={`${testID}-next`}
          touchableHighlightProps={{hitSlop: navSlop}}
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
