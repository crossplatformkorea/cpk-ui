import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type ComponentType,
  type ReactElement,
  type ReactNode,
} from 'react';
import type {ViewProps, ViewStyle} from 'react-native';
import {
  AccessibilityInfo,
  Platform,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import {css} from 'kstyled';
import {
  useAnimatedReaction,
  useSharedValue,
  withTiming,
  runOnJS,
} from 'react-native-reanimated';

import {useTheme} from '../../../providers/ThemeProvider';
import {isRTLAt} from '../../../utils/direction';
import {CalendarHeader} from './CalendarHeader';
import {CalendarPage, type CalendarPagerSlot} from './CalendarPage';
import {CalendarPager} from './CalendarPager';
import {CalendarWeekdayRow} from './CalendarWeekdayRow';
import {DEFAULT_FORMATTERS, getFormattersId, resolveLocale} from './intl';
import {isSamePalette, resolveCalendarPalette} from './palette';
import type {
  CalendarChrome,
  CalendarDateKey,
  CalendarFormatters,
  CalendarLabels,
  CalendarMarkerMap,
  CalendarMetrics,
  CalendarPageKey,
  CalendarPalette,
  CalendarProps,
  CalendarRef,
  CalendarStyles,
  CalendarViewMode,
  CalendarChangeSource,
} from './types';
import {
  resolveKeyboardAction,
  useControllable,
  useDisabledState,
  useReduceMotion,
  useShallowStable,
  useToday,
} from './useCalendarState';
import {
  addDays,
  addPages,
  clampPageKey,
  getCalendarGrid,
  isMonthKey,
  localNoon,
  normalizePageKey,
  pageFirstDate,
  pageLastDate,
  resolveMetrics,
  resolveWeekAnchor,
  resolveWeekStart,
  startOfWeek,
  toDateKeyInput,
  toDayKey,
} from './utils';

const REACTION_USES_DEPENDENCIES = Platform.OS === 'web';

const CONTAINER = css`
  align-self: center;
  width: 100%;
`;

const TWO_UP_GAP = 24;

const TWO_UP_ROW = css`
  flex-direction: row;
  align-items: flex-start;
  gap: 24px;
`;

const COLUMN = css`
  flex: 1;
`;

const EMPTY_MARKERS: CalendarMarkerMap = Object.freeze({});
const EMPTY_STYLES: CalendarStyles = Object.freeze({});

const DEFAULT_LABELS: Required<CalendarLabels> = Object.freeze({
  previousMonth: 'Previous month',
  nextMonth: 'Next month',
  previousWeek: 'Previous week',
  nextWeek: 'Next week',
  today: 'Today',
  weekNumber: 'Week',
  pageAnnouncement: (pageTitle: string) => pageTitle,
});

/** A Sunday, used only to derive weekday header labels. Never rendered. */
const WEEKDAY_LABEL_ANCHOR = localNoon(2024, 0, 7);

const COLLAPSE_DURATION = 220;
const BADGE_FONT_SCALE_LIMIT = 1.3;
const SINGLE_DOT_FONT_SCALE_LIMIT = 1.5;

/**
 * react-native-web passes the DOM `KeyboardEvent` (`event.key`). React Native
 * 0.88 added a native `onKeyDown` for hardware keyboards whose key sits on
 * `event.nativeEvent`. Older React Native never fires it.
 */
type KeyboardEventLike = {
  key?: string;
  shiftKey?: boolean;
  nativeEvent?: {key?: string; shiftKey?: boolean};
  preventDefault?: () => void;
  /** The calendar element on the web, for reading its writing direction. */
  currentTarget?: unknown;
};

/** One handler covers web and native without a `.web.tsx` split. */
const KeyboardView = View as unknown as ComponentType<
  Omit<ViewProps, 'onKeyDown'> & {
    onKeyDown?: (event: KeyboardEventLike) => void;
  }
>;

function buildGeometry(
  metrics: CalendarMetrics,
  narrowColumn: number | undefined,
): CalendarChrome['geometry'] {
  // The circle of a day fits its column. A day clips what is wider.
  const pillSize = narrowColumn ?? metrics.numberSize;

  return Object.freeze({
    row: {height: metrics.rowHeight},
    cell: {height: metrics.rowHeight, paddingTop: metrics.pillOffset},
    pill: {
      width: pillSize,
      height: pillSize,
      borderRadius: pillSize / 2,
    },
    dayText: {fontSize: metrics.dayFontSize},
    badgeText: {fontSize: metrics.badgeFontSize},
    dot: {
      width: metrics.dotSize,
      height: metrics.dotSize,
      borderRadius: metrics.dotSize / 2,
    },
    dotRow: {height: metrics.dotRowHeight},
    weekNumber: {width: metrics.weekNumberWidth},
    weekNumberText: {fontSize: metrics.weekdayFontSize},
  });
}

function CalendarContainer(
  props: CalendarProps,
  ref: React.Ref<CalendarRef>,
): ReactElement {
  const {
    value,
    defaultValue,
    onChange,
    month,
    defaultMonth,
    onMonthChange,
    mode: modeProp,
    defaultMode,
    onModeChange,
    collapseProgress,
    locale: localeProp,
    weekStart: weekStartProp,
    today: todayProp,
    fixedWeeks = true,
    markers = EMPTY_MARKERS,
    showDots = true,
    maxDotsPerDay = 3,
    showWeekNumbers = false,
    showOutsideDays = true,
    minDate,
    maxDate,
    disabledDates,
    isDateDisabled,
    showHeader = true,
    showNavigationButtons = true,
    showWeekdayRow = true,
    paging = 'swipe',
    monthsToShow: monthsToShowProp = 1,
    size,
    maxFontSizeMultiplier = 1.6,
    colors,
    styles: stylesProp = EMPTY_STYLES,
    style,
    formatters: formattersProp,
    renderHeader,
    renderWeekdayLabel,
    renderDay,
    selectionAnimation = false,
    onDayLongPress,
    onDisabledDayPress,
    labels: labelsPropInput,
    accessibilityLabel,
    testID = 'calendar',
  } = props;

  const {theme, media} = useTheme();
  const {fontScale} = useWindowDimensions();
  const reduceMotion = useReduceMotion();

  const locale = useMemo(() => localeProp ?? resolveLocale(), [localeProp]);
  const weekStart = useMemo(
    () => weekStartProp ?? resolveWeekStart(locale),
    [locale, weekStartProp],
  );

  const todayNoon = useToday(todayProp);
  const todayKey = useMemo(() => toDayKey(todayNoon), [todayNoon]);

  // Value comparison, not identity, for the three props callers almost always
  // write as inline object literals. Without it `chrome` is rebuilt on every
  // parent render and all 42 day cells re-render — the exact regression the
  // memo test suite pins for `colors` but never checked for these.
  const labelsProp = useShallowStable(labelsPropInput);
  const styles = useShallowStable(stylesProp);
  const formattersInput = useShallowStable(formattersProp);

  // A field passed as undefined keeps its default; a spread would erase it.
  const formatters = useMemo<CalendarFormatters>(
    () =>
      formattersInput
        ? Object.freeze({
            monthTitle:
              formattersInput.monthTitle ?? DEFAULT_FORMATTERS.monthTitle,
            weekTitle:
              formattersInput.weekTitle ?? DEFAULT_FORMATTERS.weekTitle,
            weekdayLabel:
              formattersInput.weekdayLabel ?? DEFAULT_FORMATTERS.weekdayLabel,
            dayNumber:
              formattersInput.dayNumber ?? DEFAULT_FORMATTERS.dayNumber,
            dayAccessibilityLabel:
              formattersInput.dayAccessibilityLabel ??
              DEFAULT_FORMATTERS.dayAccessibilityLabel,
          })
        : DEFAULT_FORMATTERS,
    [formattersInput],
  );
  const formattersId = getFormattersId(formatters);

  const [mode, setModeState] = useControllable<CalendarViewMode>(
    modeProp,
    defaultMode ?? 'month',
  );
  // A week is one page of seven days, however many months are asked for.
  const monthsToShow = mode === 'week' ? 1 : monthsToShowProp;

  // ── selection ───────────────────────────────────────────────────────────────
  const isValueControlled = value !== undefined;
  const [selectedKeyState, setSelectedKeyState] =
    useState<CalendarDateKey | null>(() =>
      defaultValue == null ? null : toDateKeyInput(defaultValue),
    );

  const selectedKey = isValueControlled
    ? value === null
      ? null
      : toDateKeyInput(value)
    : selectedKeyState;

  // ── paging ──────────────────────────────────────────────────────────────────
  const isMonthControlled = month !== undefined;
  // The first page: `defaultMonth`, else the month of the selection the
  // calendar starts with (controlled or not), else the month of today.
  const [pageKeyState, setPageKeyState] = useState<CalendarPageKey>(() => {
    const anchor = defaultMonth ?? selectedKey ?? todayNoon;

    // A month key names no day. It is kept whole, so that week mode can pick
    // the week to show from the selection.
    if (typeof anchor === 'string' && isMonthKey(anchor)) return anchor;

    // In the week view, which `mode` sets as well as `defaultMode`, the day
    // itself is kept. The week is cut from it when the page is drawn, so the
    // day stays in view when `weekStart` changes.
    if (mode === 'week') {
      return typeof anchor === 'string' ? anchor : toDayKey(anchor);
    }

    return normalizePageKey(
      anchor,
      mode,
      weekStartProp ?? resolveWeekStart(localeProp ?? resolveLocale()),
      monthsToShow,
    );
  });

  const pageInput =
    month === undefined
      ? pageKeyState
      : typeof month === 'string'
        ? month
        : toDayKey(month);

  // In week mode an anchor that names only a month resolves to the week of
  // the selected day, else of today, else of the 1st: the row the month grid
  // collapses to. The day is picked once for that anchor, when the calendar
  // opens, when the anchor changes and when the mode becomes week, and then
  // kept. A later change of the selection or of today does not turn the page.
  const weekAnchorMonth =
    mode === 'week' && isMonthKey(pageInput) ? pageInput : null;
  const resolveWeekAnchorDay = (): {
    month: CalendarPageKey;
    day: CalendarDateKey;
  } | null =>
    weekAnchorMonth === null
      ? null
      : {
          month: weekAnchorMonth,
          day: resolveWeekAnchor(
            weekAnchorMonth,
            selectedKey,
            todayKey,
            weekStart,
            fixedWeeks,
            monthsToShowProp,
          ),
        };
  const [weekAnchorState, setWeekAnchorState] = useState(resolveWeekAnchorDay);
  let weekAnchor = weekAnchorState;

  if ((weekAnchor?.month ?? null) !== weekAnchorMonth) {
    // Derived state: React renders again at once with the new anchor.
    weekAnchor = resolveWeekAnchorDay();
    setWeekAnchorState(weekAnchor);
  }

  const weekAnchorDay = weekAnchor?.day;
  const pageKey = useMemo(
    () =>
      normalizePageKey(
        weekAnchorDay ?? pageInput,
        mode,
        weekStart,
        monthsToShow,
      ),
    [mode, monthsToShow, pageInput, weekAnchorDay, weekStart],
  );

  const [focusedKey, setFocusedKey] = useState<CalendarDateKey | null>(null);

  // ── grids ───────────────────────────────────────────────────────────────────
  const gridFor = useCallback(
    (key: CalendarPageKey) =>
      getCalendarGrid({
        pageKey: key,
        mode,
        weekStart,
        fixedWeeks,
        showWeekNumbers,
        locale,
        formatters,
        formattersId,
      }),
    [
      fixedWeeks,
      formatters,
      formattersId,
      locale,
      mode,
      showWeekNumbers,
      weekStart,
    ],
  );

  const previousPageKey = useMemo(
    () => addPages(pageKey, -1, mode, weekStart, monthsToShow),
    [mode, monthsToShow, pageKey, weekStart],
  );
  const nextPageKey = useMemo(
    () => addPages(pageKey, 1, mode, weekStart, monthsToShow),
    [mode, monthsToShow, pageKey, weekStart],
  );

  const currentGrid = useMemo(() => gridFor(pageKey), [gridFor, pageKey]);

  // ── theming and geometry ────────────────────────────────────────────────────
  // Value comparison, not identity: `theme` and an inline `colors` object are both
  // rebuilt on every parent render, and a new palette would re-render every cell.
  const paletteRef = useRef<CalendarPalette | null>(null);
  const palette = useMemo(() => {
    const next = resolveCalendarPalette(theme, colors);
    const previous = paletteRef.current;

    if (previous && isSamePalette(previous, next)) {
      return previous;
    }

    paletteRef.current = next;

    return next;
  }, [colors, theme]);

  const resolvedSize =
    size ?? (media.isDesktop || media.isTablet ? 'expanded' : 'regular');

  const metrics = useMemo(
    () => resolveMetrics(resolvedSize, fontScale, maxFontSizeMultiplier),
    [fontScale, maxFontSizeMultiplier, resolvedSize],
  );

  // The width of a day column, while it is narrower than the day number:
  // on a narrow phone at a large font scale, or in a narrow parent.
  const [narrowColumn, setNarrowColumn] = useState<number>();
  const geometry = useMemo(
    () => buildGeometry(metrics, narrowColumn),
    [metrics, narrowColumn],
  );

  // A field passed as undefined keeps its default; a spread would erase it.
  const labels = useMemo<Required<CalendarLabels>>(
    () =>
      labelsProp
        ? Object.freeze({
            previousMonth:
              labelsProp.previousMonth ?? DEFAULT_LABELS.previousMonth,
            nextMonth: labelsProp.nextMonth ?? DEFAULT_LABELS.nextMonth,
            previousWeek:
              labelsProp.previousWeek ?? DEFAULT_LABELS.previousWeek,
            nextWeek: labelsProp.nextWeek ?? DEFAULT_LABELS.nextWeek,
            today: labelsProp.today ?? DEFAULT_LABELS.today,
            weekNumber: labelsProp.weekNumber ?? DEFAULT_LABELS.weekNumber,
            pageAnnouncement:
              labelsProp.pageAnnouncement ?? DEFAULT_LABELS.pageAnnouncement,
          })
        : DEFAULT_LABELS,
    [labelsProp],
  );

  // ── constraints ─────────────────────────────────────────────────────────────
  const {
    resolver: isDisabled,
    version: disabledVersion,
    minKey,
    maxKey,
  } = useDisabledState({minDate, maxDate, disabledDates, isDateDisabled});

  // ── latest-value refs, so no handler identity depends on a changing callback ─
  const selectionIntent = useRef<CalendarDateKey | null>(null);
  const callbacksRef = useRef({
    selectionAnimation,
    onChange,
    onMonthChange,
    onModeChange,
    onDayLongPress,
    onDisabledDayPress,
  });

  const stateRef = useRef({
    pageKey,
    selectedKey,
    mode,
    weekStart,
    monthsToShow,
    isMonthControlled,
    isValueControlled,
    isModeControlled: modeProp !== undefined,
    minKey,
    maxKey,
  });

  useEffect(() => {
    callbacksRef.current = {
      selectionAnimation,
      onChange,
      onMonthChange,
      onModeChange,
      onDayLongPress,
      onDisabledDayPress,
    };
  }, [
    selectionAnimation,
    onChange,
    onDayLongPress,
    onDisabledDayPress,
    onModeChange,
    onMonthChange,
  ]);

  useEffect(() => {
    stateRef.current = {
      pageKey,
      selectedKey,
      mode,
      weekStart,
      monthsToShow,
      isMonthControlled,
      isValueControlled,
      isModeControlled: modeProp !== undefined,
      minKey,
      maxKey,
    };
  }, [
    isMonthControlled,
    isValueControlled,
    maxKey,
    minKey,
    mode,
    modeProp,
    monthsToShow,
    pageKey,
    selectedKey,
    weekStart,
  ]);

  // The day the keys have just moved to, which takes DOM focus on the web. It
  // waits for the page that shows the day, which a controlled `month` may
  // bring in a later render. A newer action replaces or drops it.
  const focusIntent = useRef<CalendarDateKey | null>(null);

  // Every page turn passes through here, so this is where `minDate` and
  // `maxDate` stop the swipe, the buttons, the keys and the ref alike.
  const boundPage = useCallback((key: CalendarPageKey): CalendarPageKey => {
    const current = stateRef.current;
    const pageOf = (bound: CalendarDateKey | null): CalendarPageKey | null =>
      bound === null
        ? null
        : normalizePageKey(
            bound,
            current.mode,
            current.weekStart,
            current.monthsToShow,
          );

    return clampPageKey(
      key,
      current.pageKey,
      pageOf(current.minKey),
      pageOf(current.maxKey),
    );
  }, []);

  const goToPage = useCallback(
    (requestedKey: CalendarPageKey, source: CalendarChangeSource) => {
      const current = stateRef.current;
      const nextKey = boundPage(requestedKey);

      if (source !== 'keyboard') {
        // A button, a swipe or the ref turns the page without moving focus.
        focusIntent.current = null;
      }

      if (nextKey !== requestedKey && nextKey === current.pageKey) {
        // Already on the last page the bounds allow.
        return;
      }

      if (!current.isMonthControlled) {
        setPageKeyState(nextKey);
      }

      const first = pageFirstDate(nextKey, current.mode, current.weekStart);

      callbacksRef.current.onMonthChange?.(
        new Date(first.getFullYear(), first.getMonth(), first.getDate()),
        nextKey,
        source,
      );
    },
    [boundPage],
  );

  const stepPage = useCallback(
    (delta: number, source: CalendarChangeSource) => {
      const current = stateRef.current;

      goToPage(
        addPages(
          current.pageKey,
          delta,
          current.mode,
          current.weekStart,
          current.monthsToShow,
        ),
        source,
      );
    },
    [goToPage],
  );

  const handleSwipeCommit = useCallback(
    (delta: number) => stepPage(delta, 'swipe'),
    [stepPage],
  );

  const focusKey = useCallback(
    (key: CalendarDateKey, source: CalendarChangeSource): boolean => {
      const current = stateRef.current;
      const targetPage = normalizePageKey(
        key,
        current.mode,
        current.weekStart,
        current.monthsToShow,
      );

      if (boundPage(targetPage) !== targetPage) {
        // The day is on a page past `minDate` or `maxDate`.
        return false;
      }

      if (source !== 'keyboard') {
        focusIntent.current = null;
      }

      setFocusedKey(key);

      if (targetPage !== current.pageKey) {
        goToPage(targetPage, source);
      }

      return true;
    },
    [boundPage, goToPage],
  );

  const selectKey = useCallback(
    (key: CalendarDateKey, source: CalendarChangeSource) => {
      const current = stateRef.current;
      selectionIntent.current =
        current.selectedKey !== key &&
        (source === 'press' || source === 'keyboard')
          ? key
          : null;

      if (!current.isValueControlled) {
        setSelectedKeyState(key);
      }

      // The chosen day is the tab stop now, and a pressed day has focus.
      focusIntent.current = null;
      setFocusedKey(key);

      const date = new Date(
        +key.slice(0, 4),
        +key.slice(5, 7) - 1,
        +key.slice(8, 10),
      );

      callbacksRef.current.onChange?.(date, key, source);
    },
    [],
  );

  // ── stable cell callbacks. No inline arrow ever reaches a day cell ───────────
  const handleDayPress = useCallback(
    (key: CalendarDateKey) => selectKey(key, 'press'),
    [selectKey],
  );

  const handleDayLongPress = useCallback((key: CalendarDateKey) => {
    callbacksRef.current.onDayLongPress?.(
      new Date(+key.slice(0, 4), +key.slice(5, 7) - 1, +key.slice(8, 10)),
      key,
    );
  }, []);

  const handleDisabledDayPress = useCallback((key: CalendarDateKey) => {
    callbacksRef.current.onDisabledDayPress?.(
      new Date(+key.slice(0, 4), +key.slice(5, 7) - 1, +key.slice(8, 10)),
      key,
    );
  }, []);

  const consumeSelectionFeedback = useCallback(
    (key: CalendarDateKey, isOutside: boolean): boolean => {
      if (selectionIntent.current !== key) return false;
      // Side by side months repeat a boundary date dimmed in its neighbour;
      // the in-month copy plays it when that month is on screen.
      const current = stateRef.current;
      if (isOutside && current.monthsToShow > 1) {
        for (let index = 0; index < current.monthsToShow; index++) {
          const monthKey = addPages(
            current.pageKey,
            index,
            current.mode,
            current.weekStart,
            1,
          );
          if (key.startsWith(monthKey)) return false;
        }
      }
      selectionIntent.current = null;
      return callbacksRef.current.selectionAnimation;
    },
    [],
  );
  useEffect(() => {
    if (selectionIntent.current !== selectedKey) selectionIntent.current = null;
  }, [focusedKey, selectedKey]);

  const consumeFocusRequest = useCallback((key: CalendarDateKey): boolean => {
    if (focusIntent.current !== key) return false;
    focusIntent.current = null;
    return true;
  }, []);
  useEffect(() => {
    // The days of the page that has just arrived run their effects first. A
    // request none of them took is for a day this page does not show, and it
    // is dropped so that a later page turn does not move focus.
    focusIntent.current = null;
  }, [pageKey]);

  const chrome = useMemo<CalendarChrome>(
    () =>
      Object.freeze({
        palette,
        metrics,
        geometry,
        showDots,
        maxDots:
          fontScale > SINGLE_DOT_FONT_SCALE_LIMIT
            ? 1
            : Math.max(maxDotsPerDay, 0),
        showBadges: fontScale <= BADGE_FONT_SCALE_LIMIT,
        maxFontSizeMultiplier,
        fontScale,
        labels,
        styles,
        renderDay,
        onPress: handleDayPress,
        selectionAnimation,
        consumeSelectionFeedback,
        consumeFocusRequest,
        testID,
        onLongPress: onDayLongPress ? handleDayLongPress : undefined,
        onDisabledPress: onDisabledDayPress
          ? handleDisabledDayPress
          : undefined,
      }),
    [
      consumeFocusRequest,
      consumeSelectionFeedback,
      fontScale,
      geometry,
      handleDayLongPress,
      handleDayPress,
      handleDisabledDayPress,
      labels,
      maxDotsPerDay,
      maxFontSizeMultiplier,
      metrics,
      onDayLongPress,
      onDisabledDayPress,
      palette,
      renderDay,
      selectionAnimation,
      showDots,
      styles,
      testID,
    ],
  );

  // ── collapse ────────────────────────────────────────────────────────────────
  const internalCollapse = useSharedValue(mode === 'week' ? 1 : 0);
  const collapse = collapseProgress ?? internalCollapse;
  const activeRow = useSharedValue(0);

  const anchorKey =
    selectedKey &&
    selectedKey >= currentGrid.firstKey &&
    selectedKey <= currentGrid.lastKey
      ? selectedKey
      : todayKey >= currentGrid.firstKey && todayKey <= currentGrid.lastKey
        ? todayKey
        : currentGrid.firstKey;

  const activeRowIndex = useMemo(() => {
    for (let i = 0; i < currentGrid.days.length; i++) {
      if (currentGrid.days[i].key === anchorKey) {
        return (i / 7) | 0;
      }
    }

    return 0;
  }, [anchorKey, currentGrid]);

  useEffect(() => {
    activeRow.value = mode === 'week' ? 0 : activeRowIndex;
  }, [activeRow, activeRowIndex, mode]);

  // The mode `setMode` was asked to reach without the transition.
  const instantMode = useRef<CalendarViewMode | null>(null);

  useEffect(() => {
    const instant = reduceMotion || instantMode.current === mode;

    instantMode.current = null;

    if (collapseProgress) {
      return;
    }

    internalCollapse.value = withTiming(mode === 'week' ? 1 : 0, {
      duration: instant ? 0 : COLLAPSE_DURATION,
    });
  }, [collapseProgress, internalCollapse, mode, reduceMotion]);

  const commitMode = useCallback(
    (nextMode: CalendarViewMode) => {
      if (stateRef.current.mode === nextMode) {
        return;
      }

      setModeState(nextMode);
      callbacksRef.current.onModeChange?.(nextMode);
    },
    [setModeState],
  );

  useAnimatedReaction(
    () => collapse.value,
    (progress, previous) => {
      if (previous === null) {
        return;
      }

      if (progress >= 0.999 && previous < 0.999) {
        runOnJS(commitMode)('week');
      } else if (progress <= 0.001 && previous > 0.001) {
        runOnJS(commitMode)('month');
      }
    },
    // Only the web needs the array. On native, Reanimated 4.8+ ignores it and
    // warns on every render; earlier versions derive the same dependencies
    // from the worklet's closure when it is omitted.
    REACTION_USES_DEPENDENCIES ? [collapse, commitMode] : undefined,
  );

  // ── derived chrome values ───────────────────────────────────────────────────
  const weekdayLabels = useMemo(() => {
    const anchor = startOfWeek(WEEKDAY_LABEL_ANCHOR, weekStart);

    return Object.freeze(
      Array.from({length: 7}, (_, index) =>
        formatters.weekdayLabel(addDays(anchor, index), locale),
      ),
    );
  }, [formatters, locale, weekStart]);

  const headerDate = useMemo(
    () => pageFirstDate(pageKey, mode, weekStart),
    [mode, pageKey, weekStart],
  );

  const title = useMemo(() => {
    if (mode === 'week') {
      return formatters.weekTitle(headerDate, addDays(headerDate, 6), locale);
    }

    if (monthsToShow > 1) {
      const secondMonth = pageFirstDate(nextPageKey, mode, weekStart);

      return `${formatters.monthTitle(headerDate, locale)} – ${formatters.monthTitle(
        addDays(secondMonth, -1),
        locale,
      )}`;
    }

    return formatters.monthTitle(headerDate, locale);
  }, [
    formatters,
    headerDate,
    locale,
    mode,
    monthsToShow,
    nextPageKey,
    weekStart,
  ]);

  // Compared against each neighbouring page's own month/week range, not against the
  // padded grid, so a min date on the 1st really does disable the previous button.
  const canGoPrevious =
    minKey === null ||
    toDayKey(pageLastDate(previousPageKey, mode, weekStart, monthsToShow)) >=
      minKey;
  const canGoNext =
    maxKey === null ||
    toDayKey(pageFirstDate(nextPageKey, mode, weekStart)) <= maxKey;

  const goPrevious = useCallback(() => stepPage(-1, 'button'), [stepPage]);
  const goNext = useCallback(() => stepPage(1, 'button'), [stepPage]);

  const headerContext = useMemo(
    () => ({
      title,
      date: headerDate,
      mode,
      canGoPrevious,
      canGoNext,
      goPrevious,
      goNext,
    }),
    [canGoNext, canGoPrevious, goNext, goPrevious, headerDate, mode, title],
  );

  const announcedTitle = useRef<string | null>(null);

  useEffect(() => {
    if (announcedTitle.current === null) {
      announcedTitle.current = title;

      return;
    }

    if (announcedTitle.current === title) {
      return;
    }

    announcedTitle.current = title;
    AccessibilityInfo.announceForAccessibility(labels.pageAnnouncement(title));
  }, [labels, title]);

  // ── roving focus target ─────────────────────────────────────────────────────
  const tabbableKey = useMemo<CalendarDateKey>(() => {
    // An outside day that is not drawn cannot be focused. The month after this
    // one draws its own days when it is shown beside it.
    const inPage = (key: CalendarDateKey): boolean =>
      key >= currentGrid.firstKey &&
      key <= currentGrid.lastKey &&
      (showOutsideDays ||
        currentGrid.days.some(
          (day) =>
            day.key === key &&
            (!day.isOutside || (monthsToShow > 1 && key > pageKey)),
        ));

    if (focusedKey !== null && inPage(focusedKey)) {
      return focusedKey;
    }

    if (selectedKey !== null && inPage(selectedKey)) {
      return selectedKey;
    }

    if (inPage(todayKey)) {
      return todayKey;
    }

    for (const day of currentGrid.days) {
      if (!day.isOutside) {
        return day.key;
      }
    }

    return currentGrid.firstKey;
  }, [
    currentGrid,
    focusedKey,
    monthsToShow,
    pageKey,
    selectedKey,
    showOutsideDays,
    todayKey,
  ]);

  // The header bubbles its keys here right after it marks them. They belong to
  // the control that has the focus there, such as a Select in `renderHeader`.
  const keyInHeader = useRef(false);
  const handleHeaderKeyDown = useCallback((): void => {
    keyInHeader.current = true;
  }, []);

  const handleKeyDown = useCallback(
    (event: KeyboardEventLike) => {
      if (keyInHeader.current) {
        keyInHeader.current = false;

        return;
      }

      const key = event.key ?? event.nativeEvent?.key;

      if (!key) {
        return;
      }

      const action = resolveKeyboardAction({
        key,
        shiftKey: (event.shiftKey ?? event.nativeEvent?.shiftKey) === true,
        focusedKey: tabbableKey,
        weekStart: stateRef.current.weekStart,
        isRTL: isRTLAt(event.currentTarget),
        mode: stateRef.current.mode,
      });

      if (!action) {
        return;
      }

      event.preventDefault?.();

      if (action.type === 'select') {
        // Same rule as a pointer press: a disabled day is never selected.
        const day = currentGrid.days.find(
          (candidate) => candidate.key === tabbableKey,
        );

        if (day && isDisabled(day, markers[tabbableKey])) {
          return;
        }

        selectKey(tabbableKey, 'keyboard');

        return;
      }

      const moved = focusKey(action.key, 'keyboard');

      // The browser keeps its focus ring where it is unless the day the keys
      // reached is focused.
      focusIntent.current =
        moved && Platform.OS === 'web' && action.key !== tabbableKey
          ? action.key
          : null;
    },
    [currentGrid, focusKey, isDisabled, markers, selectKey, tabbableKey],
  );

  // ── imperative API ──────────────────────────────────────────────────────────
  useImperativeHandle(
    ref,
    () => ({
      goToMonth: (target) => {
        const current = stateRef.current;

        goToPage(
          normalizePageKey(
            target,
            current.mode,
            current.weekStart,
            current.monthsToShow,
          ),
          'imperative',
        );
      },
      goToToday: () => {
        const current = stateRef.current;

        goToPage(
          normalizePageKey(
            todayKey,
            current.mode,
            current.weekStart,
            current.monthsToShow,
          ),
          'imperative',
        );
      },
      next: () => stepPage(1, 'imperative'),
      previous: () => stepPage(-1, 'imperative'),
      setMode: (nextMode, animated = true) => {
        instantMode.current =
          animated || stateRef.current.mode === nextMode ? null : nextMode;
        commitMode(nextMode);
      },
      focusDay: (key) => {
        focusKey(key, 'imperative');
      },
    }),
    [commitMode, focusKey, goToPage, stepPage, todayKey],
  );

  // ── page rendering ──────────────────────────────────────────────────────────
  const rowCount = mode === 'week' ? 1 : currentGrid.rowCount;
  const collapsible = mode === 'week' || (monthsToShow === 1 && rowCount > 1);

  // Preloaded pages repeat boundary dates. Only the visible slot may consume
  // deliberate feedback, otherwise an offscreen copy steals the spring.
  const quietChrome = useMemo<CalendarChrome>(
    () => ({
      ...chrome,
      consumeSelectionFeedback: undefined,
      consumeFocusRequest: undefined,
    }),
    [chrome],
  );

  const renderGrid = useCallback(
    (
      gridPageKey: CalendarPageKey,
      gridTestID: string,
      isVisibleSlot: boolean,
    ): ReactNode => {
      const grid = gridFor(gridPageKey);

      return (
        <CalendarPage
          activeRow={activeRow}
          chrome={isVisibleSlot ? chrome : quietChrome}
          collapse={collapse}
          collapsible={collapsible}
          disabledVersion={disabledVersion}
          grid={grid}
          isDisabled={isDisabled}
          markers={markers}
          selectedKey={selectedKey}
          showOutsideDays={showOutsideDays}
          showWeekNumbers={showWeekNumbers}
          // One day of the calendar is in the tab order, and it is in sight.
          tabbableKey={isVisibleSlot ? tabbableKey : null}
          testID={gridTestID}
          todayKey={todayKey}
        />
      );
    },
    [
      activeRow,
      chrome,
      collapse,
      collapsible,
      disabledVersion,
      gridFor,
      isDisabled,
      markers,
      quietChrome,
      selectedKey,
      showOutsideDays,
      showWeekNumbers,
      tabbableKey,
      todayKey,
    ],
  );

  const renderSlot = useCallback(
    (slotPageKey: CalendarPageKey): ReactNode => {
      const isVisibleSlot = slotPageKey === pageKey;
      if (monthsToShow === 1) {
        return renderGrid(
          slotPageKey,
          `${testID}-page-${slotPageKey}`,
          isVisibleSlot,
        );
      }

      const monthKeys: CalendarPageKey[] = [slotPageKey];

      for (let index = 1; index < monthsToShow; index++) {
        monthKeys.push(addPages(slotPageKey, index, mode, weekStart, 1));
      }

      return (
        <View style={TWO_UP_ROW}>
          {monthKeys.map((monthKey) => (
            <View key={monthKey} style={COLUMN}>
              {renderGrid(
                monthKey,
                `${testID}-page-${monthKey}`,
                isVisibleSlot,
              )}
            </View>
          ))}
        </View>
      );
    },
    [mode, monthsToShow, pageKey, renderGrid, testID, weekStart],
  );

  const slots = useMemo<readonly CalendarPagerSlot[]>(() => {
    if (paging === 'none') {
      return [{key: pageKey, offset: 0, node: renderSlot(pageKey)}];
    }

    // A page past `minDate` or `maxDate` is not mounted, so there is nothing
    // to swipe to.
    return [
      ...(canGoPrevious
        ? [
            {
              key: previousPageKey,
              offset: -1,
              node: renderSlot(previousPageKey),
            },
          ]
        : []),
      {key: pageKey, offset: 0, node: renderSlot(pageKey)},
      ...(canGoNext
        ? [{key: nextPageKey, offset: 1, node: renderSlot(nextPageKey)}]
        : []),
    ];
  }, [
    canGoNext,
    canGoPrevious,
    nextPageKey,
    pageKey,
    paging,
    previousPageKey,
    renderSlot,
  ]);

  const containerStyle = useMemo<ViewStyle>(
    () => ({
      backgroundColor: palette.background,
      maxWidth: metrics.cellSize * 7 * 1.6 * monthsToShow,
    }),
    [metrics.cellSize, monthsToShow, palette.background],
  );

  // The days share the width with `flex: 1`, which gives a calendar that
  // nothing stretches no width of its own, and its days were drawn over
  // each other. This empty view is as wide as seven day numbers side by
  // side, so a parent that is as wide as its content gets that width. In a
  // narrower parent it is cut to the parent, where a least width on the
  // calendar would push it past the edge. Its margin takes back the gap a
  // caller's style puts after it.
  const ownWidth = useMemo<ViewStyle>(() => {
    const {gap, rowGap} = StyleSheet.flatten([styles.container, style]) ?? {};
    const after = rowGap ?? gap;

    return {
      height: 0,
      marginBottom: typeof after === 'number' ? -after : 0,
      maxWidth: '100%',
      width:
        (metrics.numberSize * 7 +
          (showWeekNumbers ? metrics.weekNumberWidth : 0)) *
          monthsToShow +
        TWO_UP_GAP * (monthsToShow - 1),
    };
  }, [metrics, monthsToShow, showWeekNumbers, style, styles.container]);

  // The width of a day column at a width of the pager, while it is narrower
  // than the day number. A calendar with room for its day numbers gets
  // `undefined` every time and does not render again.
  const narrowColumnAt = useCallback(
    (width: number): number | undefined => {
      const month =
        (width - TWO_UP_GAP * (monthsToShow - 1)) / monthsToShow -
        (showWeekNumbers ? metrics.weekNumberWidth : 0);
      const column = month / 7;

      return column < metrics.numberSize ? Math.max(column, 0) : undefined;
    },
    [metrics, monthsToShow, showWeekNumbers],
  );

  // The pager is as wide as the days of a page have together, whatever
  // padding and borders the calendar has around it.
  const pagerWidth = useRef<number | undefined>(undefined);
  const handlePagerWidth = useCallback(
    (width: number): void => {
      pagerWidth.current = width;
      setNarrowColumn(narrowColumnAt(width));
    },
    [narrowColumnAt],
  );

  // The size or the font scale can change while the width stays, and then
  // no layout is reported.
  useEffect(() => {
    if (pagerWidth.current !== undefined) {
      setNarrowColumn(narrowColumnAt(pagerWidth.current));
    }
  }, [narrowColumnAt]);

  const weekdayRow = !showWeekdayRow ? null : monthsToShow === 1 ? (
    <CalendarWeekdayRow
      maxFontSizeMultiplier={maxFontSizeMultiplier}
      metrics={metrics}
      palette={palette}
      renderWeekdayLabel={renderWeekdayLabel}
      showWeekNumbers={showWeekNumbers}
      styles={styles}
      testID={testID}
      weekStart={weekStart}
      weekdayLabels={weekdayLabels}
    />
  ) : (
    <View style={TWO_UP_ROW}>
      {Array.from({length: monthsToShow}, (_, index) => (
        <View key={`weekday-row-${index}`} style={COLUMN}>
          <CalendarWeekdayRow
            maxFontSizeMultiplier={maxFontSizeMultiplier}
            metrics={metrics}
            palette={palette}
            renderWeekdayLabel={renderWeekdayLabel}
            showWeekNumbers={showWeekNumbers}
            styles={styles}
            testID={testID}
            weekStart={weekStart}
            weekdayLabels={weekdayLabels}
          />
        </View>
      ))}
    </View>
  );

  return (
    <KeyboardView
      accessibilityLabel={accessibilityLabel ?? title}
      onKeyDown={handleKeyDown}
      style={[CONTAINER, containerStyle, styles.container, style]}
      testID={testID}
    >
      <View style={ownWidth} testID={`${testID}-own-width`} />
      {showHeader ? (
        <CalendarHeader
          canGoNext={canGoNext}
          canGoPrevious={canGoPrevious}
          headerContext={headerContext}
          labels={labels}
          maxFontSizeMultiplier={maxFontSizeMultiplier}
          metrics={metrics}
          mode={mode}
          onKeyDown={handleHeaderKeyDown}
          onNext={goNext}
          onPrevious={goPrevious}
          palette={palette}
          renderHeader={renderHeader}
          showNavigationButtons={showNavigationButtons}
          styles={styles}
          testID={testID}
          title={title}
        />
      ) : null}

      {weekdayRow}

      <CalendarPager
        activeRow={activeRow}
        collapse={collapse}
        onCommit={handleSwipeCommit}
        onWidth={handlePagerWidth}
        reduceMotion={reduceMotion}
        rowCount={rowCount}
        rowHeight={metrics.rowHeight}
        slots={slots}
        swipeEnabled={paging === 'swipe'}
        testID={`${testID}-pager`}
      />
    </KeyboardView>
  );
}

export const Calendar = React.memo(forwardRef(CalendarContainer));

export default Calendar;

export * from './types';
