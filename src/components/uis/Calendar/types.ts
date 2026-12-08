import type {ReactNode} from 'react';
import type {StyleProp, TextStyle, ViewStyle} from 'react-native';

/**
 * Canonical day key. ALWAYS `yyyy-MM-dd`, zero padded, in the DEVICE LOCAL calendar.
 * Keys sort lexicographically, so range checks are plain string compares.
 */
export type CalendarDateKey = string;

/** Canonical month key. ALWAYS `yyyy-MM`. */
export type CalendarMonthKey = string;

/**
 * The key identifying one pager page: a month key in `mode='month'`, a day key
 * (the first day of the week) in `mode='week'`.
 */
export type CalendarPageKey = CalendarMonthKey | CalendarDateKey;

/** 0 = Sunday … 6 = Saturday. Same numbering as `Date.prototype.getDay()`. */
export type WeekStart = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/** A day of the week: 0 = Sunday … 6 = Saturday, whatever `weekStart` is. */
export type CalendarWeekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/** `month` shows the whole month grid, `week` one row of seven days. */
export type CalendarViewMode = 'month' | 'week';

/**
 * A preset (`compact` 36, `regular` 44, `expanded` 56) or the height of a day
 * cell in points, before the system font size scales it.
 */
export type CalendarSizeType = 'compact' | 'regular' | 'expanded' | number;

/**
 * What caused a selection or a page change: a `press` on a day, a `swipe`, a
 * header `button`, a `keyboard` key, or a method on the ref (`imperative`).
 */
export type CalendarChangeSource =
  'press' | 'swipe' | 'button' | 'keyboard' | 'imperative';

/**
 * Structural shape of a Reanimated `SharedValue<number>` in `[0, 1]`.
 * Declared structurally so the public API is not pinned to a Reanimated version.
 */
export type CalendarCollapseProgress = {
  /**
   * 0 shows the full month, 1 a single week, and values between are mid
   * collapse.
   */
  value: number;
};

export type CalendarDot = {
  /** Stable identity within the day. Used as the React key. */
  key: string;
  /**
   * The fill of this dot. Without it the dot takes the `dot` color of the
   * palette.
   */
  color?: string;
};

/**
 * Everything one day cell can be decorated with. Looked up O(1) by `CalendarDateKey`.
 * Marker objects SHOULD be referentially stable across renders so the cell memo bails.
 */
export type CalendarMarker = {
  /**
   * Small dots under the day number, in this order. The calendar draws at most
   * `maxDotsPerDay` of them and none when `showDots` is false.
   */
  dots?: readonly CalendarDot[];
  /** Overrides the selected pill background for this day only. */
  selectedColor?: string;
  /**
   * Overrides the day number color when the day is NOT selected. A disabled
   * day and a day of a neighboring month keep their own colors.
   */
  textColor?: string;
  /** Tiny caption under the number. Hidden when the font scale exceeds 1.3. */
  badgeText?: string;
  /**
   * The color of `badgeText`. Without it the caption takes the `badgeText`
   * color of the palette.
   */
  badgeColor?: string;
  /**
   * Stops this day from being selected. It is checked before `disabledDates`,
   * `minDate`, `maxDate` and `isDateDisabled`.
   */
  disabled?: boolean;
  /**
   * Appended to the accessibility label of the day, e.g. "3 events". Dots and
   * badges are not announced, so say here what they stand for.
   */
  accessibilityHint?: string;
};

/** The markers of every decorated day, keyed by `yyyy-MM-dd`. */
export type CalendarMarkerMap = Readonly<
  Record<CalendarDateKey, CalendarMarker>
>;

export type CalendarDayModel = {
  /** The day as `yyyy-MM-dd`. The same key `onChange` and `markers` use. */
  key: CalendarDateKey;
  /** Local noon of that calendar day. Noon anchoring keeps DST off the day boundary. */
  date: Date;
  /** The day number, 1 to 31, before any locale formatting. */
  dayOfMonth: number;
  /** 0 = Sunday, independent of `weekStart`. */
  weekday: CalendarWeekday;
  /** True when the cell belongs to the previous or next month (month mode only). */
  isOutside: boolean;
  /** 0 based row index inside the page grid. */
  weekIndex: number;
  /** Week number, only computed when `showWeekNumbers` is true, else 0. */
  weekNumber: number;
};

export type CalendarDayState = {
  /** The day this cell shows. */
  day: CalendarDayModel;
  /**
   * True for the day that `value` (or the uncontrolled selection) points at.
   */
  isSelected: boolean;
  /** True for the day `today` resolves to. */
  isToday: boolean;
  /**
   * True when a marker, `disabledDates`, `minDate`, `maxDate` or
   * `isDateDisabled` blocks the day. A press on it does not select.
   */
  isDisabled: boolean;
  /** The entry of `markers` for this day, when there is one. */
  marker?: CalendarMarker;
};

/** The resolved, frozen color set threaded to every cell as one prop. */
export type CalendarPalette = Readonly<{
  /**
   * The fill behind the whole calendar. Transparent unless set, so the calendar
   * takes the surface it sits on.
   */
  background: string;
  /** The month or week title in the header. */
  headerText: string;
  /** The previous and next arrows in the header. */
  navIcon: string;
  /** The weekday initials above the grid, Monday to Friday. */
  weekdayLabel: string;
  /** The numbers in the week number column. */
  weekNumberLabel: string;
  /** The day numbers of the shown month, Monday to Friday. */
  dayText: string;
  /** Sunday day numbers and the Sunday initial above the grid. */
  sundayText: string;
  /** Saturday day numbers and the Saturday initial above the grid. */
  saturdayText: string;
  /** Day numbers that belong to the previous or next month. */
  outsideText: string;
  /**
   * Day numbers that cannot be selected. They are also drawn at 55% opacity.
   */
  disabledText: string;
  /**
   * The number of today while it is not selected. It wins over the weekend
   * colors.
   */
  todayText: string;
  /** The ring around today while it is not selected. */
  todayRing: string;
  /** The filled circle behind the selected day. */
  selectedBackground: string;
  /**
   * The number on the selected circle. When `colors` sets
   * `selectedBackground` without it, the calendar picks the theme text color
   * that stays readable on that background.
   */
  selectedText: string;
  /** The fill of a day cell while it is pressed. */
  underlay: string;
  /**
   * The border token of the theme. The calendar draws nothing with it; it is
   * there for `renderDay`, which receives the whole palette.
   */
  border: string;
  /** Marker dots that set no `color` of their own. */
  dot: string;
  /** Marker badge captions that set no `badgeColor`. */
  badgeText: string;
}>;

/** Caller facing overrides. Every key defaults to a cpk-ui theme token. */
export type CalendarColors = Partial<CalendarPalette>;

/**
 * Resolved geometry, in points. Every value is a pure function of `size` and
 * the font scale.
 */
export type CalendarMetrics = Readonly<{
  /**
   * The height of a day cell without the gap between rows: `size` times the
   * font scale, kept between 32 and 96. `renderDay` receives it as `cellSize`.
   */
  cellSize: number;
  /** The extra height added to `cellSize` to form a row. */
  rowGap: number;
  /**
   * The height of one week row and of each pressable day: `cellSize` plus
   * `rowGap`.
   */
  rowHeight: number;
  /** The height of the row of weekday initials. */
  weekdayRowHeight: number;
  /** The height of the default header. */
  headerHeight: number;
  /** Edge of the round day pill. */
  numberSize: number;
  /** The font size of a day number. */
  dayFontSize: number;
  /** The font size of the weekday initials and of the week numbers. */
  weekdayFontSize: number;
  /**
   * The font size of the header title. The arrows are drawn 1.1 times as large.
   */
  headerFontSize: number;
  /** The font size of a marker badge caption. */
  badgeFontSize: number;
  /** The diameter of a marker dot. */
  dotSize: number;
  /** The height kept under the day pill for the dots. */
  dotRowHeight: number;
  /** Constant top inset of the day pill, so decorations never move the number. */
  pillOffset: number;
  /** The width of the week number column. */
  weekNumberWidth: number;
}>;

export type CalendarFormatters = {
  /** Header title, e.g. "August 2026" or "2026년 8월". */
  monthTitle: (date: Date, locale: string) => string;
  /** Header title in week mode, e.g. "Aug 23 – 29, 2026". */
  weekTitle: (start: Date, end: Date, locale: string) => string;
  /** Weekday column header, e.g. "S" or "일". */
  weekdayLabel: (date: Date, locale: string) => string;
  /** Day number. Respects locale numbering systems. */
  dayNumber: (date: Date, locale: string) => string;
  /**
   * Full accessibility label, e.g. "Monday, August 24, 2026". Include the
   * weekday: the short weekday labels above the grid are hidden from
   * assistive technology, so this label is where it is announced.
   */
  dayAccessibilityLabel: (date: Date, locale: string) => string;
};

export type CalendarLabels = {
  /**
   * The name of the previous button in month mode. "Previous month" unless set.
   */
  previousMonth?: string;
  /** The name of the next button in month mode. "Next month" unless set. */
  nextMonth?: string;
  /**
   * The name of the previous button in week mode. "Previous week" unless set.
   */
  previousWeek?: string;
  /** The name of the next button in week mode. "Next week" unless set. */
  nextWeek?: string;
  /** Appended to the today cell accessibility label. */
  today?: string;
  /**
   * Put before the number in the accessibility label of a week number, as in
   * "Week 35". Used only with `showWeekNumbers`.
   */
  weekNumber?: string;
  /**
   * Builds the sentence announced to screen readers on iOS and Android when
   * the page changes. It receives the new title and returns it unchanged
   * unless set. On the web the title itself is read, as a live region.
   */
  pageAnnouncement?: (pageTitle: string) => string;
};

export type CalendarStyles = {
  /** The outer view. The `style` prop is applied after it. */
  container?: StyleProp<ViewStyle>;
  /**
   * The default header row with the arrows and the title. Not used with
   * `renderHeader`.
   */
  header?: StyleProp<ViewStyle>;
  /** The month or week title in the default header. */
  headerTitle?: StyleProp<TextStyle>;
  /** The row of weekday initials above the grid. */
  weekdayRow?: StyleProp<ViewStyle>;
  /** The text of one weekday initial. Not used with `renderWeekdayLabel`. */
  weekdayLabel?: StyleProp<TextStyle>;
  /** One row of seven days. */
  weekRow?: StyleProp<ViewStyle>;
  /** The pressable area of every day. */
  dayCell?: StyleProp<ViewStyle>;
  /**
   * The number of every day. The outside, disabled, selected and today text
   * parts are applied after it, in that order.
   */
  dayText?: StyleProp<TextStyle>;
  /** Added to `dayCell` for the selected day. */
  selectedDayCell?: StyleProp<ViewStyle>;
  /** Added to `dayText` for the selected day. */
  selectedDayText?: StyleProp<TextStyle>;
  /** Added to `dayCell` for today. */
  todayDayCell?: StyleProp<ViewStyle>;
  /**
   * Added to `dayText` for today. It is applied last, so it wins over
   * `selectedDayText`.
   */
  todayDayText?: StyleProp<TextStyle>;
  /** Added to `dayText` for days of the previous or next month. */
  outsideDayText?: StyleProp<TextStyle>;
  /** Added to `dayText` for days that cannot be selected. */
  disabledDayText?: StyleProp<TextStyle>;
  /** The row that holds the marker dots of a day. */
  dotRow?: StyleProp<ViewStyle>;
  /** One marker dot. */
  dot?: StyleProp<ViewStyle>;
  /** The marker caption under the day number. */
  badgeText?: StyleProp<TextStyle>;
};

export type CalendarRenderDay = (
  ctx: CalendarDayState & {
    /**
     * The resolved colors, so a custom cell matches the rest of the calendar.
     */
    palette: CalendarPalette;
    /** The height of a day cell in points, without the gap between rows. */
    cellSize: number;
    /** Maximum ink diameter that fits the measured column during selection motion. */
    contentMaxSize?: number;
  },
) => ReactNode;

/**
 * Everything invariant across all cells of a page.
 * Created once per (theme, size, callbacks) change and compared by identity.
 */
export type CalendarChrome = Readonly<{
  /** The colors after `colors` is laid over the theme. */
  palette: CalendarPalette;
  /** The sizes resolved from `size` and the font scale. */
  metrics: CalendarMetrics;
  /** Pre built geometry style objects. Stable while `metrics` is stable. */
  geometry: Readonly<{
    /** The height of a week row. */
    row: ViewStyle;
    /** The height and top inset of a day cell. */
    cell: ViewStyle;
    /** The size and corner radius of the round day pill. */
    pill: ViewStyle;
    /** The font size of a day number. */
    dayText: TextStyle;
    /** The font size of a badge caption. */
    badgeText: TextStyle;
    /** The size and corner radius of a marker dot. */
    dot: ViewStyle;
    /** The height of the row of dots. */
    dotRow: ViewStyle;
    /** The width of the week number column. */
    weekNumber: ViewStyle;
    /** The font size of a week number. */
    weekNumberText: TextStyle;
  }>;
  /** Whether marker dots are drawn. The `showDots` prop. */
  showDots: boolean;
  /**
   * How many dots a day shows at most: `maxDotsPerDay`, or 1 when the font
   * scale is above 1.5.
   */
  maxDots: number;
  /**
   * Whether badge captions are drawn. False when the font scale is above 1.3.
   */
  showBadges: boolean;
  /** The cap on font scaling passed to every text node. */
  maxFontSizeMultiplier: number;
  /** The font scale of the device, before the cap. */
  fontScale: number;
  /** The `labels` prop with every missing entry filled in. */
  labels: Required<CalendarLabels>;
  /** The `styles` prop, or an empty object. */
  styles: CalendarStyles;
  /** The `renderDay` prop. */
  renderDay?: CalendarRenderDay;
  /**
   * Selects the day with this key. Called by an enabled cell when it is
   * pressed.
   */
  onPress: (key: CalendarDateKey) => void;
  /** Whether cells reserve room for the selection spring. */
  selectionAnimation: boolean;
  /**
   * Asked by a cell that has just become selected. It returns true once, for
   * the day the user chose by press or keyboard, when the cell should play the
   * selection motion.
   */
  consumeSelectionFeedback?: (
    key: CalendarDateKey,
    isOutside: boolean,
  ) => boolean;
  /**
   * Asked on the web by a cell that has just become the tab stop. It returns
   * true once, for the day the arrow keys moved to, when the cell should take
   * DOM focus.
   */
  consumeFocusRequest?: (key: CalendarDateKey) => boolean;
  /**
   * The `testID` of the calendar, `calendar` unless set. Rows and days put it
   * in front of their own ids.
   */
  testID: string;
  /**
   * Reports a long press on an enabled day. Set only when `onDayLongPress` is.
   */
  onLongPress?: (key: CalendarDateKey) => void;
  /**
   * Reports a press on a disabled day. Set only when `onDisabledDayPress` is.
   */
  onDisabledPress?: (key: CalendarDateKey) => void;
}>;

/** Resolves whether a day is blocked. Identity changes are tracked by `disabledVersion`. */
export type CalendarDisabledResolver = (
  day: CalendarDayModel,
  marker?: CalendarMarker,
) => boolean;

export type CalendarHeaderContext = {
  /**
   * The formatted title of the page: the month, the week range, or both
   * months joined by a dash when two are shown.
   */
  title: string;
  /**
   * The first day of the page, at local noon: the 1st of the month, or the
   * first day of the week.
   */
  date: Date;
  /** Whether the calendar shows a month or a week. */
  mode: CalendarViewMode;
  /**
   * False when `minDate` leaves no selectable day on the previous page. Disable
   * your back control with it.
   */
  canGoPrevious: boolean;
  /**
   * False when `maxDate` leaves no selectable day on the next page. Disable
   * your forward control with it.
   */
  canGoNext: boolean;
  /**
   * Turns to the previous page and reports `button` as the source to
   * `onMonthChange`.
   */
  goPrevious: () => void;
  /**
   * Turns to the next page and reports `button` as the source to
   * `onMonthChange`.
   */
  goNext: () => void;
};

export type CalendarProps = {
  /**
   * Plays a short pop on the day the user has just chosen by press or
   * keyboard. Choosing the same day again, turning the page and changing
   * `value` from outside stay still, and so does everything when the system
   * asks for reduced motion.
   */
  selectionAnimation?: boolean;
  /**
   * Controlled selection. `null` clears it. A `Date` is normalized to its
   * local day key. Without `month` or `defaultMonth`, the calendar opens on
   * the month of this day. A later change does not move the page: set `month`
   * to follow the selection.
   */
  value?: Date | CalendarDateKey | null;
  /**
   * Uncontrolled initial selection. Ignored when `value !== undefined`.
   * Without `defaultMonth`, the calendar opens on the month of this day.
   */
  defaultValue?: Date | CalendarDateKey | null;
  /**
   * Called when the user picks an enabled day by press or keyboard. It is
   * called again when that day is already the selected one, so a screen can
   * clear the selection on a second press. Never fired on mount or when
   * `value` changes. Prefer `key` for persistence, `date` is provided for
   * interop and is local midnight.
   */
  onChange?: (
    date: Date,
    key: CalendarDateKey,
    source: CalendarChangeSource,
  ) => void;

  /**
   * Controlled page anchor: `'yyyy-MM'`, `'yyyy-MM-dd'` or a `Date`. The
   * calendar shows the month, or in week mode the week, that contains it.
   * Update it in `onMonthChange`, or the page does not turn. It is shown as
   * given, also when it lies before `minDate` or after `maxDate`.
   */
  month?: Date | CalendarPageKey;
  /**
   * The page shown first when `month` is not set. Without it the calendar
   * opens on the month of `value` or `defaultValue`, or of today.
   */
  defaultMonth?: Date | CalendarPageKey;
  /**
   * Called when the page turns by swipe, header button, keyboard or ref
   * method. `firstDayOfPage` is local midnight of the 1st of the month, or of
   * the first day of the week in week mode. `key` is `yyyy-MM` in month mode
   * and the `yyyy-MM-dd` of that first day in week mode.
   */
  onMonthChange?: (
    firstDayOfPage: Date,
    key: CalendarPageKey,
    source: CalendarChangeSource,
  ) => void;

  /**
   * Controlled view: `month` shows the whole month, `week` one row of seven
   * days. The row is the week that contains the page anchor (`month` or
   * `defaultMonth`). An anchor that names only a month, which is also what
   * turning the month leaves, gives the week of the selected day when the
   * month grid shows that day, else the week of today when the grid shows it,
   * else the week of the 1st. That week is picked when the calendar opens,
   * when the anchor changes and when the view becomes `week`. It then stays:
   * a later change of `value` alone does not turn the page.
   */
  mode?: CalendarViewMode;
  /** The view shown first when `mode` is not set. `month` unless given. */
  defaultMode?: CalendarViewMode;
  /**
   * Called when the view switches through `setMode` on the ref, or when a
   * `collapseProgress` you drive reaches 0 (month) or 1 (week).
   */
  onModeChange?: (mode: CalendarViewMode) => void;
  /**
   * Optional shared value in `[0, 1]`: 0 = full month, 1 = single week.
   * When supplied the caller owns the collapse animation and the component only reads it.
   * When omitted the component animates internally on `mode` change.
   */
  collapseProgress?: CalendarCollapseProgress;

  /**
   * BCP-47 tag for the title, the weekday initials, the day numbers and the
   * spoken day labels. Defaults to the runtime locale.
   */
  locale?: string;
  /**
   * The first column of the grid: 0 is Sunday, 1 Monday, 6 Saturday.
   * Defaults to the CLDR first day of the resolved locale region.
   */
  weekStart?: WeekStart;
  /**
   * Injectable "now". A key is used verbatim, which lets hosts supply a day
   * resolved in a business timezone instead of the device timezone.
   * Defaults to an internal clock that re-arms at local midnight.
   */
  today?: Date | CalendarDateKey;
  /**
   * Always render 6 rows so the height never changes between months. On
   * unless set to false, which shows only the 4 to 6 rows a month needs.
   */
  fixedWeeks?: boolean;

  /**
   * Dots, a caption, colors and a disabled state for single days, keyed by
   * `yyyy-MM-dd`. MUST be memoized by the caller: a new object re-renders
   * every row.
   */
  markers?: CalendarMarkerMap;
  /**
   * Draws the `dots` of each marker under the day number. Set false to hide
   * them all.
   */
  showDots?: boolean;
  /**
   * The most dots drawn under one day; the rest of the list is dropped. When
   * the system font scale is above 1.5 a day shows one dot at most.
   */
  maxDotsPerDay?: number;
  /**
   * Adds a leading column with the number of each week. Weeks follow ISO 8601
   * when the week starts on Monday; otherwise week 1 is the week of January 1.
   */
  showWeekNumbers?: boolean;
  /**
   * Shows the days of the previous and next month that fill the first and
   * last rows, dimmed but selectable. Set false to leave those cells empty.
   */
  showOutsideDays?: boolean;

  /**
   * The earliest day that can be selected. The page that holds it is the
   * first one: the previous button is disabled there, and a swipe, the keys
   * and the ref methods stop on it.
   */
  minDate?: Date | CalendarDateKey;
  /**
   * The latest day that can be selected. The page that holds it is the last
   * one: the next button is disabled there, and a swipe, the keys and the ref
   * methods stop on it.
   */
  maxDate?: Date | CalendarDateKey;
  /**
   * Days that cannot be selected, as `yyyy-MM-dd` keys. Normalized to a `Set`
   * once per identity change, so memoize the list.
   */
  disabledDates?: ReadonlySet<CalendarDateKey> | readonly CalendarDateKey[];
  /**
   * Return true to disable a day that the other rules let through. Called
   * only for the mounted pages. Must be pure and cheap, and keep its identity
   * between renders.
   */
  isDateDisabled?: (date: Date, key: CalendarDateKey) => boolean;

  /**
   * Shows the title and the arrows above the grid. Set false to drive the page
   * from your own controls.
   */
  showHeader?: boolean;
  /**
   * Shows the previous and next arrows in the default header. Without them the
   * title stays centered.
   */
  showNavigationButtons?: boolean;
  /** Shows the row of weekday initials above the grid. */
  showWeekdayRow?: boolean;
  /**
   * `swipe` lets a horizontal drag turn the page and keeps the neighboring
   * pages mounted, except one that lies past `minDate` or `maxDate`. `none`
   * mounts the current page only; the arrows, the keyboard and the ref still
   * turn it.
   */
  paging?: 'swipe' | 'none';
  /**
   * 2 puts two months side by side for wide screens and turns two months at a
   * time. The pairs are fixed from January: January with February, March with
   * April. Week mode shows one week whatever this is.
   */
  monthsToShow?: 1 | 2;
  /**
   * The height of a day cell: `compact` 36, `regular` 44, `expanded` 56, or a
   * number of points. Without it the calendar is `expanded` when the provider
   * reports a tablet or desktop width and `regular` below. The seven columns
   * share the width, up to 11.2 times the cell height per month.
   */
  size?: CalendarSizeType;
  /**
   * Multiplier cap applied to every text node, and to the row heights that
   * grow with the system font size. 1.6 unless set.
   */
  maxFontSizeMultiplier?: number;

  /**
   * Replaces single colors of the calendar. Every key left out keeps its theme
   * color.
   */
  colors?: CalendarColors;
  /**
   * Styles for each part: `container`, `header`, `headerTitle`, `weekdayRow`,
   * `weekdayLabel`, `weekRow`, `dayCell`, `dayText`, `selectedDayCell`,
   * `selectedDayText`, `todayDayCell`, `todayDayText`, `outsideDayText`,
   * `disabledDayText`, `dotRow`, `dot` and `badgeText`.
   */
  styles?: CalendarStyles;
  /** Style of the outer view, applied after `styles.container`. */
  style?: StyleProp<ViewStyle>;
  /**
   * Replaces any of the functions that write the title, the weekday initials,
   * the day numbers and the spoken day labels. The ones left out use `Intl`.
   */
  formatters?: Partial<CalendarFormatters>;

  /**
   * Draws the header in place of the default title and arrows. Must be
   * referentially stable.
   */
  renderHeader?: (ctx: CalendarHeaderContext) => ReactNode;
  /**
   * Draws one weekday initial above the grid. `weekday` is 0 for Sunday and
   * `label` the text the calendar would have shown.
   */
  renderWeekdayLabel?: (ctx: {
    weekday: CalendarWeekday;
    label: string;
  }) => ReactNode;
  /**
   * Full control of the content of a cell: it replaces the number, the pill,
   * the dots and the caption. Receives everything precomputed, must not
   * format dates itself. The cell stays the pressable and keeps its label.
   */
  renderDay?: CalendarRenderDay;

  /**
   * Called when an enabled day is pressed and held. It does not select the day.
   */
  onDayLongPress?: (date: Date, key: CalendarDateKey) => void;
  /**
   * Called when a disabled day is pressed, so the screen can say why it is
   * not available. The day is not selected.
   */
  onDisabledDayPress?: (date: Date, key: CalendarDateKey) => void;

  /**
   * The words the calendar gives assistive technology: the names of the
   * arrows, "Today", the week number prefix and the page announcement. They
   * are English unless set.
   */
  labels?: CalendarLabels;
  /**
   * Names the calendar for assistive technology. The title of the page unless
   * set.
   */
  accessibilityLabel?: string;
  /**
   * Identifies the outer view in tests, `calendar` unless set. It is also the
   * prefix of the ids of the parts: `-header`, `-header-title`, `-prev`,
   * `-next`, `-weekday-row`, `-weekday-0` to `-weekday-6`, `-pager`,
   * `-page-2026-08`, `-week-2026-08-23` and `-day-2026-08-24`, as in
   * `calendar-day-2026-08-24`.
   */
  testID?: string;
};

export type CalendarRef = {
  /**
   * Turns to the page that contains this month or day and calls
   * `onMonthChange`. The page changes at once, without a slide. A target past
   * `minDate` or `maxDate` stops on the page that holds the bound.
   */
  goToMonth: (month: Date | CalendarPageKey) => void;
  /**
   * Turns to the page that contains today, at once. It does not select today.
   */
  goToToday: () => void;
  /**
   * Turns one page forward, at once: a month, a week, or two months when two
   * are shown. It does nothing on the page that holds `maxDate`.
   */
  next: () => void;
  /**
   * Turns one page back, at once. It does nothing on the page that holds
   * `minDate`.
   */
  previous: () => void;
  /**
   * Switches between the month and the week view and calls `onModeChange`.
   * With a controlled `mode`, the view changes once the prop does. Pass
   * `animated` as false to switch without the transition; it has no effect
   * while `collapseProgress` drives the view.
   */
  setMode: (mode: CalendarViewMode, animated?: boolean) => void;
  /**
   * Makes this day the one the arrow keys start from and the Tab key stops
   * on, and turns to its page when it is on another one. The day is not
   * selected. A day on a page past `minDate` or `maxDate` is left alone.
   */
  focusDay: (key: CalendarDateKey) => void;
};
