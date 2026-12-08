import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
  type ReactElement,
} from 'react';
import type {LayoutChangeEvent, TextStyle, ViewStyle} from 'react-native';
import {Platform, Pressable, Text, View} from 'react-native';
import {css} from 'kstyled';

import type {
  CalendarChrome,
  CalendarDayModel,
  CalendarMarker,
  CalendarPalette,
} from './types';
import {setDomAttribute} from '../../../utils/dom';
import {DISABLED_OPACITY} from '../../../utils/disabled';
import {isSameMarker} from './utils';
import {
  SelectionFeedback,
  SELECTION_FEEDBACK_PEAK_SCALE,
  type SelectionFeedbackHandle,
} from '../SelectionFeedback/SelectionFeedback';

const CELL = css`
  flex: 1;
  align-items: center;
  justify-content: flex-start;
  overflow: hidden;
  border-radius: 10px;
`;

const PILL = css`
  align-items: center;
  justify-content: center;
`;

const DAY_TEXT = css`
  text-align: center;
  font-weight: 500;
`;

const DECORATIONS = css`
  position: absolute;
  bottom: 0;
  start: 0;
  end: 0;
  align-items: center;
  justify-content: flex-end;
`;

const DOT_ROW = css`
  flex-direction: row;
  align-items: center;
  justify-content: center;
  gap: 2px;
`;

const BADGE_TEXT = css`
  text-align: center;
`;

export type CalendarDayProps = {
  /** The day this cell shows. */
  day: CalendarDayModel;
  /** Precomputed by the grid builder. A cell never formats a date itself. */
  dayLabel: string;
  /**
   * The full spoken date, with the today label and the marker hint already
   * appended.
   */
  accessibilityLabel: string;
  /** Fills the pill and reports the cell as selected. */
  isSelected: boolean;
  /** Draws the ring around the number while the day is not selected. */
  isToday: boolean;
  /**
   * Dims the number and reports the cell as disabled. A press calls
   * `chrome.onDisabledPress` in place of `chrome.onPress`.
   */
  isDisabled: boolean;
  /** Roving tab index: exactly one cell per page is tabbable. */
  isTabbable: boolean;
  /** Inert spacer for an out of month day when `showOutsideDays` is false. */
  isHidden: boolean;
  /** The decorations of this day, when `markers` has an entry for it. */
  marker?: CalendarMarker;
  /** Colors, sizes, labels and callbacks shared by every cell of the page. */
  chrome: CalendarChrome;
};

function resolveTextColor(args: {
  palette: CalendarPalette;
  isSelected: boolean;
  isDisabled: boolean;
  isToday: boolean;
  isOutside: boolean;
  weekday: number;
  markerTextColor?: string;
}): string {
  const {
    palette,
    isSelected,
    isDisabled,
    isToday,
    isOutside,
    weekday,
    markerTextColor,
  } = args;

  if (isSelected) {
    return palette.selectedText;
  }

  if (isDisabled) {
    return palette.disabledText;
  }

  if (isOutside) {
    return palette.outsideText;
  }

  if (markerTextColor) {
    return markerTextColor;
  }

  if (isToday) {
    return palette.todayText;
  }

  if (weekday === 0) {
    return palette.sundayText;
  }

  if (weekday === 6) {
    return palette.saturdayText;
  }

  return palette.dayText;
}

function CalendarDayContainer(props: CalendarDayProps): ReactElement {
  const {
    day,
    dayLabel,
    accessibilityLabel,
    isSelected,
    isToday,
    isDisabled,
    isTabbable,
    isHidden,
    marker,
    chrome,
  } = props;

  const {palette, metrics, geometry, styles} = chrome;
  const [cellWidth, setCellWidth] = useState<number | null>(null);
  const onLayout = useCallback((event: LayoutChangeEvent): void => {
    const width = event.nativeEvent.layout.width;
    if (Number.isFinite(width) && width > 0)
      setCellWidth((previous) =>
        previous !== null && Math.abs(previous - width) < 0.5
          ? previous
          : width,
      );
  }, []);
  // Font scale grows row height, while seven columns still share one viewport.
  // Reserve room for the spring rather than clipping a larger circle to a pill.
  const contentMaxSize =
    !chrome.selectionAnimation || cellWidth === null
      ? undefined
      : cellWidth / SELECTION_FEEDBACK_PEAK_SCALE;
  const pillGeometry = useMemo(() => {
    if (contentMaxSize === undefined || metrics.numberSize <= contentMaxSize)
      return geometry.pill;
    return {
      ...geometry.pill,
      width: contentMaxSize,
      height: contentMaxSize,
      borderRadius: contentMaxSize / 2,
    };
  }, [contentMaxSize, geometry.pill, metrics.numberSize]);
  const feedback = useRef<SelectionFeedbackHandle>(null);
  useEffect(() => {
    if (isSelected && chrome.consumeSelectionFeedback?.(day.key, day.isOutside))
      feedback.current?.play();
  }, [chrome.consumeSelectionFeedback, day.isOutside, day.key, isSelected]);

  const pillStyle = useMemo<ViewStyle | null>(() => {
    if (isSelected) {
      return {
        backgroundColor: marker?.selectedColor ?? palette.selectedBackground,
      };
    }

    if (isToday) {
      return {borderWidth: 1.5, borderColor: palette.todayRing};
    }

    return null;
  }, [isSelected, isToday, marker?.selectedColor, palette]);

  const textStyle = useMemo<TextStyle>(
    () => ({
      color: resolveTextColor({
        palette,
        isSelected,
        isDisabled,
        isToday,
        isOutside: day.isOutside,
        weekday: day.weekday,
        markerTextColor: marker?.textColor,
      }),
      opacity: isDisabled ? DISABLED_OPACITY : 1,
    }),
    [
      day.isOutside,
      day.weekday,
      isDisabled,
      isSelected,
      isToday,
      marker?.textColor,
      palette,
    ],
  );

  const handlePress = useCallback(() => {
    if (isDisabled) {
      chrome.onDisabledPress?.(day.key);

      return;
    }

    chrome.onPress(day.key);
  }, [chrome, day.key, isDisabled]);

  const handleLongPress = useCallback(() => {
    if (isDisabled) {
      return;
    }

    chrome.onLongPress?.(day.key);
  }, [chrome, day.key, isDisabled]);

  // A disabled day still takes the press that reports it, so it cannot use
  // Pressable's `disabled`; and react-native-web's Pressable overwrites an
  // `aria-disabled` prop with that one. On the web the state is therefore put
  // on the element itself.
  const cellRef = useRef<ComponentRef<typeof Pressable>>(null);

  useEffect(() => {
    if (Platform.OS === 'web') {
      setDomAttribute(
        cellRef.current,
        'aria-disabled',
        isDisabled ? 'true' : undefined,
      );
    }
  }, [isDisabled]);

  // The arrow keys move the tab stop. On the web the browser's focus, and the
  // focus ring with it, only follows when the new day is focused. The keys
  // always turn to the month of the day, so the copy a neighboring month
  // shows of it leaves the request to the day itself.
  useEffect(() => {
    if (
      Platform.OS === 'web' &&
      isTabbable &&
      !day.isOutside &&
      chrome.consumeFocusRequest?.(day.key)
    ) {
      cellRef.current?.focus();
    }
  }, [chrome.consumeFocusRequest, day.isOutside, day.key, isTabbable]);

  const cellStyle = useCallback(
    ({pressed}: {pressed: boolean}) =>
      pressed && !isDisabled
        ? [
            CELL,
            geometry.cell,
            {backgroundColor: palette.underlay},
            styles.dayCell,
            isSelected ? styles.selectedDayCell : null,
            isToday ? styles.todayDayCell : null,
          ]
        : [
            CELL,
            geometry.cell,
            styles.dayCell,
            isSelected ? styles.selectedDayCell : null,
            isToday ? styles.todayDayCell : null,
          ],
    [geometry.cell, isDisabled, isSelected, isToday, palette.underlay, styles],
  );

  if (isHidden) {
    return (
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[CELL, geometry.cell]}
        testID={`${chrome.testID}-day-${day.key}-spacer`}
      />
    );
  }

  const dots =
    chrome.showDots && marker?.dots?.length
      ? marker.dots.slice(0, chrome.maxDots)
      : null;

  const badgeText =
    chrome.showBadges && marker?.badgeText ? marker.badgeText : null;

  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      accessibilityState={{disabled: isDisabled, selected: isSelected}}
      // A day is a toggle button. aria-selected is not valid on a button, and
      // react-native-web does not map accessibilityState.
      {...(Platform.OS === 'web' ? {'aria-pressed': isSelected} : null)}
      onLayout={chrome.selectionAnimation ? onLayout : undefined}
      onLongPress={chrome.onLongPress ? handleLongPress : undefined}
      onPress={handlePress}
      ref={cellRef}
      style={cellStyle}
      tabIndex={isTabbable ? 0 : -1}
      testID={`${chrome.testID}-day-${day.key}`}
    >
      {chrome.renderDay ? (
        <SelectionFeedback active={isSelected} ref={feedback} variant="pop">
          {chrome.renderDay({
            day,
            isSelected,
            isToday,
            isDisabled,
            marker,
            palette,
            cellSize: metrics.cellSize,
            contentMaxSize,
          })}
        </SelectionFeedback>
      ) : (
        <>
          <SelectionFeedback active={isSelected} ref={feedback} variant="pop">
            <View style={[PILL, pillGeometry, pillStyle]}>
              <Text
                adjustsFontSizeToFit={Platform.OS === 'ios'}
                maxFontSizeMultiplier={chrome.maxFontSizeMultiplier}
                minimumFontScale={0.8}
                numberOfLines={1}
                style={[
                  DAY_TEXT,
                  geometry.dayText,
                  textStyle,
                  styles.dayText,
                  day.isOutside ? styles.outsideDayText : null,
                  isDisabled ? styles.disabledDayText : null,
                  isSelected ? styles.selectedDayText : null,
                  isToday ? styles.todayDayText : null,
                ]}
              >
                {dayLabel}
              </Text>
            </View>
          </SelectionFeedback>

          {dots || badgeText ? (
            <View
              importantForAccessibility="no"
              pointerEvents="none"
              style={DECORATIONS}
            >
              {dots ? (
                <View style={[DOT_ROW, geometry.dotRow, styles.dotRow]}>
                  {dots.map((dot) => (
                    <View
                      key={dot.key}
                      style={[
                        geometry.dot,
                        {backgroundColor: dot.color ?? palette.dot},
                        styles.dot,
                      ]}
                    />
                  ))}
                </View>
              ) : null}
              {badgeText ? (
                <Text
                  maxFontSizeMultiplier={chrome.maxFontSizeMultiplier}
                  numberOfLines={1}
                  style={[
                    BADGE_TEXT,
                    geometry.badgeText,
                    {color: marker?.badgeColor ?? palette.badgeText},
                    styles.badgeText,
                  ]}
                >
                  {badgeText}
                </Text>
              ) : null}
            </View>
          ) : null}
        </>
      )}
    </Pressable>
  );
}

const areDaysEqual = (a: CalendarDayProps, b: CalendarDayProps): boolean =>
  a.day === b.day &&
  a.dayLabel === b.dayLabel &&
  a.isSelected === b.isSelected &&
  a.isToday === b.isToday &&
  a.isDisabled === b.isDisabled &&
  a.isTabbable === b.isTabbable &&
  a.isHidden === b.isHidden &&
  a.chrome === b.chrome &&
  a.accessibilityLabel === b.accessibilityLabel &&
  isSameMarker(a.marker, b.marker);

export const CalendarDay = React.memo(CalendarDayContainer, areDaysEqual);

export default CalendarDay;
