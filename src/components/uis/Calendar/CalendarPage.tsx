import React, {type ReactElement, type ReactNode} from 'react';
import {View} from 'react-native';
import {css} from 'kstyled';
import Animated, {useAnimatedStyle} from 'react-native-reanimated';

import {CalendarWeekRow} from './CalendarWeekRow';
import type {
  CalendarChrome,
  CalendarCollapseProgress,
  CalendarDateKey,
  CalendarDisabledResolver,
  CalendarMarkerMap,
} from './types';
import type {CalendarGrid} from './utils';

const GRID = css`
  align-self: stretch;
`;

const COLLAPSE_FADE_END = 0.6;

type CollapsingRowProps = {
  /** The 0 based index of this row in the page. */
  weekIndex: number;
  /** 0 for the full month, 1 for a single week. */
  collapse: CalendarCollapseProgress;
  /** The index of the row that stays visible when the month collapses. */
  activeRow: CalendarCollapseProgress;
  /** The week row to fade. */
  children: ReactNode;
};

/**
 * The week view is the month grid, clipped. Only this opacity and the frame
 * transform move while the calendar collapses, so the transition costs zero
 * React renders and zero remounts.
 */
function CollapsingRow({
  weekIndex,
  collapse,
  activeRow,
  children,
}: CollapsingRowProps): ReactElement {
  const animatedStyle = useAnimatedStyle(() => {
    const progress = collapse.value;

    if (progress <= 0 || weekIndex === activeRow.value) {
      return {opacity: 1};
    }

    const faded = progress / COLLAPSE_FADE_END;

    return {opacity: 1 - (faded > 1 ? 1 : faded)};
  });

  return <Animated.View style={animatedStyle}>{children}</Animated.View>;
}

export type CalendarPageProps = {
  /** The rows and days of this page, with their labels already formatted. */
  grid: CalendarGrid;
  /** The decorations of every marked day, keyed by `yyyy-MM-dd`. */
  markers: CalendarMarkerMap;
  /** Colors, sizes, labels and callbacks shared by every cell of the page. */
  chrome: CalendarChrome;
  /** The selected day, or `null` when nothing is selected. */
  selectedKey: CalendarDateKey | null;
  /** The day drawn as today. */
  todayKey: CalendarDateKey;
  /** The one day of the page that is in the tab order. */
  tabbableKey: CalendarDateKey | null;
  /** Answers whether a day cannot be selected. */
  isDisabled: CalendarDisabledResolver;
  /** Bumped whenever min/max/disabledDates/predicate identity changes. */
  disabledVersion: number;
  /**
   * Draws the days of the neighboring months; without it they are empty cells.
   */
  showOutsideDays: boolean;
  /** Draws the leading week number column. */
  showWeekNumbers: boolean;
  /** 0 for the full month, 1 for a single week. */
  collapse: CalendarCollapseProgress;
  /** The index of the row that stays visible when the month collapses. */
  activeRow: CalendarCollapseProgress;
  /** Disables the collapse wrappers entirely when the page can never collapse. */
  collapsible: boolean;
  /**
   * Identifies the page in tests: the `testID` of the calendar, `-page-` and
   * the page key.
   */
  testID?: string;
};

function CalendarPageContainer({
  grid,
  markers,
  chrome,
  selectedKey,
  todayKey,
  tabbableKey,
  isDisabled,
  disabledVersion,
  showOutsideDays,
  showWeekNumbers,
  collapse,
  activeRow,
  collapsible,
  testID,
}: CalendarPageProps): ReactElement {
  return (
    <View style={GRID} testID={testID}>
      {grid.rows.map((row) => {
        const weekRow = (
          <CalendarWeekRow
            chrome={chrome}
            disabledVersion={disabledVersion}
            isDisabled={isDisabled}
            markers={markers}
            row={row}
            selectedKey={selectedKey}
            showOutsideDays={showOutsideDays}
            showWeekNumbers={showWeekNumbers}
            tabbableKey={tabbableKey}
            todayKey={todayKey}
          />
        );

        return collapsible ? (
          <CollapsingRow
            activeRow={activeRow}
            collapse={collapse}
            key={row.days[0].key}
            weekIndex={row.weekIndex}
          >
            {weekRow}
          </CollapsingRow>
        ) : (
          <View key={row.days[0].key}>{weekRow}</View>
        );
      })}
    </View>
  );
}

export const CalendarPage = React.memo(CalendarPageContainer);

/** One mounted pager slot. `offset` is -1 (previous), 0 (current) or 1 (next). */
export type CalendarPagerSlot = {
  /** The page key of the slot. Used as the React key. */
  key: string;
  /** Where the slot sits relative to the visible page: -1, 0 or 1. */
  offset: number;
  /** The rendered page. */
  node: ReactNode;
};

/**
 * Shared by `CalendarPager.tsx` (gesture driven) and `CalendarPager.web.tsx`
 * (scroll snap). Declared here so neither implementation has to import the other.
 */
export type CalendarPagerProps = {
  /**
   * The mounted pages: the visible one, and its neighbors when swiping is on.
   * A neighbor past `minDate` or `maxDate` is left out, and the pager does not
   * turn toward a page that is not there.
   */
  slots: readonly CalendarPagerSlot[];
  /** The number of week rows in the visible page. */
  rowCount: number;
  /** The height of one week row, in points. */
  rowHeight: number;
  /** 0 for the full month, 1 for a single week. The pager height follows it. */
  collapse: CalendarCollapseProgress;
  /** The index of the row that stays visible when the month collapses. */
  activeRow: CalendarCollapseProgress;
  /** Lets a horizontal drag turn the page. */
  swipeEnabled: boolean;
  /**
   * Settles a page turn at once, without the spring. Read by the native pager
   * only.
   */
  reduceMotion: boolean;
  /** `delta` is +1 for the next page, -1 for the previous one. */
  onCommit: (delta: number) => void;
  /**
   * Called with the width of the pager each time it is laid out: the width
   * the days of a page share, inside the padding and borders of the calendar.
   */
  onWidth?: (width: number) => void;
  /** Identifies the pager in tests. */
  testID?: string;
};

export default CalendarPage;
