import React, {
  useCallback,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
  type ReactElement,
} from 'react';
import type {StyleProp, TextStyle, ViewStyle} from 'react-native';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import {css} from 'kstyled';

import {useTheme} from '../../../providers/ThemeProvider';
import {keyOf, pressOnSpace, type KeyEventLike} from '../../../utils/keyboard';
import type {CpkTheme} from '../../../utils/theme';
import {isWeb} from '../../../utils/platform';
import {resolveLocale} from '../Calendar/intl';
import {getFontFamilies} from '../Typography/fontFamilies';
import {
  displayHour,
  padTwo,
  readTimeField,
  resolveTimeFormat,
  toHours24,
  type TimePickerField,
  type TimePickerHourCycle,
} from './timeFormat';

export {
  resolveTimeFormat,
  type TimePickerFormat,
  type TimePickerHourCycle,
  type TimePickerSegment,
} from './timeFormat';

/** The resolved color set. Every key defaults to a cpk-ui theme token. */
export type TimePickerPalette = Readonly<{
  /**
   * The fill of the hour and minute fields and of the day period option that
   * is not chosen.
   */
  fieldBackground: string;
  /** The border of a field without focus and of the day period control. */
  fieldBorder: string;
  /**
   * The border of the field that has focus. The caret and the text selection
   * in the fields take it too.
   */
  focusedFieldBorder: string;
  /** The digits in the two fields. */
  text: string;
  /** The mark between the hour and the minute. */
  separator: string;
  /** The fill of the chosen day period option. */
  selectedBackground: string;
  /** The word on the chosen day period option. */
  selectedText: string;
  /** The word on the other day period option. */
  unselectedText: string;
  /** The digits, the separator and both day period words while `disabled`. */
  disabledText: string;
}>;

/** Overrides for single colors. Every key left out keeps its theme color. */
export type TimePickerColors = Partial<TimePickerPalette>;

/** Screen reader names. Defaults come from `Intl.DisplayNames` where the runtime has it. */
export type TimePickerLabels = {
  /** Names the hour field. "Hour" where the runtime has no localized name. */
  hour?: string;
  /**
   * Names the minute field. "Minute" where the runtime has no localized name.
   */
  minute?: string;
  /**
   * Names the group of the two day period options. "AM/PM" where the runtime
   * has no localized name.
   */
  dayPeriod?: string;
};

export type TimePickerStyles = {
  /**
   * The row around the fields and the day period control. Applied after
   * `style`.
   */
  container?: StyleProp<ViewStyle>;
  /** The hour field and the minute field. */
  field?: StyleProp<TextStyle>;
  /** Added to `field` while that field has focus. */
  focusedField?: StyleProp<TextStyle>;
  /** The mark between the hour and the minute. */
  separator?: StyleProp<TextStyle>;
  /** The bordered control that holds the two day period options. */
  dayPeriod?: StyleProp<ViewStyle>;
  /** Each of the two day period options. */
  dayPeriodOption?: StyleProp<ViewStyle>;
  /** Added to `dayPeriodOption` for the chosen one. */
  selectedDayPeriodOption?: StyleProp<ViewStyle>;
  /** The word on each day period option. */
  dayPeriodText?: StyleProp<TextStyle>;
};

export type TimePickerProps = {
  /** Only the hours and minutes are read. The date part is kept on change. */
  value: Date;
  /**
   * Fires with a copy of `value` carrying the new hours and minutes, seconds zeroed,
   * whenever a typed digit or a day period press forms a valid time. It is
   * not called when the time stays the same.
   */
  onChange?: (date: Date) => void;
  /**
   * BCP-47 tag. Decides the hour cycle, separator, order and day period words.
   * Defaults to the runtime locale.
   */
  locale?: string;
  /**
   * Overrides the locale's hour cycle: `h12` shows 1 to 12 with the day
   * period control, `h23` shows 0 to 23 without it.
   */
  hourCycle?: TimePickerHourCycle;
  /**
   * Keeps the time visible but stops typing and day period presses. The text
   * takes the `disabledText` color.
   */
  disabled?: boolean;
  /** Replaces single colors. Every key left out keeps its theme color. */
  colors?: TimePickerColors;
  /**
   * The names assistive technology reads for the hour field, the minute field
   * and the day period group. They are localized from `locale` unless set.
   */
  labels?: TimePickerLabels;
  /**
   * Multiplier cap applied to every text node. The fields widen with the
   * font scale up to the same cap. 1.6 unless set.
   */
  maxFontSizeMultiplier?: number;
  /** Style of the outer row. `styles.container` is applied after it. */
  style?: StyleProp<ViewStyle>;
  /**
   * Styles for each part: `container`, `field`, `focusedField`, `separator`,
   * `dayPeriod`, `dayPeriodOption`, `selectedDayPeriodOption` and
   * `dayPeriodText`.
   */
  styles?: TimePickerStyles;
  /**
   * Identifies the outer row in tests, `time-picker` unless set. Prefix for
   * `-hour`, `-minute`, `-am` and `-pm`.
   */
  testID?: string;
};

/**
 * The colors a TimePicker draws with under `theme`: each key of `colors`, or
 * the theme token behind it.
 */
export function resolveTimePickerPalette(
  theme: CpkTheme,
  colors?: TimePickerColors,
): TimePickerPalette {
  return Object.freeze({
    fieldBackground: colors?.fieldBackground ?? theme.bg.basic,
    fieldBorder: colors?.fieldBorder ?? theme.role.border,
    focusedFieldBorder: colors?.focusedFieldBorder ?? theme.role.primary,
    text: colors?.text ?? theme.text.basic,
    separator: colors?.separator ?? theme.text.label,
    selectedBackground: colors?.selectedBackground ?? theme.role.primary,
    selectedText: colors?.selectedText ?? theme.text.contrast,
    unselectedText: colors?.unselectedText ?? theme.text.label,
    disabledText: colors?.disabledText ?? theme.text.disabled,
  });
}

type DisplayNamesLike = {of: (code: string) => string | undefined};
type DisplayNamesConstructor = new (
  locales: string[],
  options: {type: 'dateTimeField'},
) => DisplayNamesLike;

const FALLBACK_LABELS: Required<TimePickerLabels> = {
  hour: 'Hour',
  minute: 'Minute',
  dayPeriod: 'AM/PM',
};

function defaultLabels(locale: string): Required<TimePickerLabels> {
  const DisplayNames = (
    Intl as typeof Intl & {DisplayNames?: DisplayNamesConstructor}
  ).DisplayNames;

  if (typeof DisplayNames !== 'function') {
    return FALLBACK_LABELS;
  }

  try {
    const names = new DisplayNames([locale], {type: 'dateTimeField'});

    return {
      hour: names.of('hour') ?? FALLBACK_LABELS.hour,
      minute: names.of('minute') ?? FALLBACK_LABELS.minute,
      dayPeriod: names.of('dayPeriod') ?? FALLBACK_LABELS.dayPeriod,
    };
  } catch {
    return FALLBACK_LABELS;
  }
}

const ROW = css`
  flex-direction: row;
  align-items: center;
  gap: 8px;
`;

const CLOCK = css`
  flex-direction: row;
  align-items: center;
  gap: 4px;
`;

/** A time reads hour, then minute, from the left in every script: 8:30. */
const LEFT_TO_RIGHT: ViewStyle = {direction: 'ltr'};

const FIELD = css`
  min-height: 44px;
  padding: 6px 8px;
  border-width: 1px;
  border-radius: 10px;
`;

const DAY_PERIOD = css`
  flex-direction: row;
  border-width: 1px;
  border-radius: 10px;
  overflow: hidden;
`;

const DAY_PERIOD_OPTION = css`
  min-width: 48px;
  min-height: 44px;
  padding: 6px 10px;
  align-items: center;
  justify-content: center;
`;

const FIELD_FONT_SIZE = 20;

const textStyles = StyleSheet.create({
  field: {
    fontSize: FIELD_FONT_SIZE,
    fontVariant: ['tabular-nums'],
    includeFontPadding: false,
    lineHeight: 26,
    textAlign: 'center',
  },
  separator: {
    fontSize: 20,
    lineHeight: 26,
  },
  dayPeriod: {
    fontSize: 15,
    lineHeight: 20,
  },
});

const WEB_FIELD = {outlineWidth: 0} as TextStyle;

/** With two options, every arrow key leads to the other one. */
const ARROW_KEYS: readonly (string | undefined)[] = [
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
];

/**
 * Two tabular digits plus padding and border at the current font scale. A web
 * input otherwise takes the browser's ~20 character intrinsic width.
 */
function timePickerFieldWidth(fontScale: number): number {
  return Math.max(52, Math.ceil(FIELD_FONT_SIZE * fontScale * 1.3 + 18));
}

function TimePickerContainer({
  value,
  onChange,
  locale: localeProp,
  hourCycle: hourCycleProp,
  disabled = false,
  colors,
  labels: labelsProp,
  maxFontSizeMultiplier = 1.6,
  style,
  styles,
  testID = 'time-picker',
}: TimePickerProps): ReactElement {
  const {theme} = useTheme();
  const {fontScale} = useWindowDimensions();
  const fieldWidth = timePickerFieldWidth(
    Math.min(fontScale, maxFontSizeMultiplier),
  );
  const locale = useMemo(() => localeProp ?? resolveLocale(), [localeProp]);
  const format = useMemo(
    () => resolveTimeFormat(locale, hourCycleProp),
    [locale, hourCycleProp],
  );
  const palette = useMemo(
    () => resolveTimePickerPalette(theme, colors),
    [theme, colors],
  );
  // A field passed as undefined keeps its default; a spread would erase it.
  const labels = useMemo(() => {
    const defaults = defaultLabels(locale);

    return {
      hour: labelsProp?.hour ?? defaults.hour,
      minute: labelsProp?.minute ?? defaults.minute,
      dayPeriod: labelsProp?.dayPeriod ?? defaults.dayPeriod,
    };
  }, [locale, labelsProp]);
  const [focused, setFocused] = useState<TimePickerField | null>(null);
  const [draft, setDraft] = useState('');
  const minuteRef = useRef<ComponentRef<typeof TextInput>>(null);
  const dayPeriodRefs = useRef<(ComponentRef<typeof Pressable> | null)[]>([]);

  const hours = value.getHours();
  const minutes = value.getMinutes();
  const isAfternoon = hours >= 12;
  const hourText = format.padHour
    ? padTwo(displayHour(hours, format.hourCycle))
    : String(displayHour(hours, format.hourCycle));
  const minuteText = padTwo(minutes);

  const commit = useCallback(
    (nextHours: number, nextMinutes: number): void => {
      if (nextHours === hours && nextMinutes === minutes) {
        return;
      }

      const next = new Date(value.getTime());
      next.setHours(nextHours, nextMinutes, 0, 0);
      onChange?.(next);
    },
    [hours, minutes, onChange, value],
  );

  const handleChangeText = useCallback(
    (field: TimePickerField, text: string): void => {
      const entry = disabled
        ? null
        : readTimeField(text, field, format.hourCycle);

      if (!entry) {
        return;
      }

      setDraft(entry.draft);

      if (entry.value !== null) {
        if (field === 'hour') {
          commit(
            toHours24(entry.value, format.hourCycle, isAfternoon),
            minutes,
          );
        } else {
          commit(hours, entry.value);
        }
      }

      if (field === 'hour' && entry.complete) {
        minuteRef.current?.focus();
      }
    },
    [commit, disabled, format.hourCycle, hours, isAfternoon, minutes],
  );

  const handleFocus = useCallback(
    (field: TimePickerField): void => {
      setFocused(field);
      setDraft(field === 'hour' ? hourText : minuteText);
    },
    [hourText, minuteText],
  );

  const handleBlur = useCallback((field: TimePickerField): void => {
    setFocused((current) => (current === field ? null : current));
  }, []);

  const chooseDayPeriod = useCallback(
    (afternoon: boolean): void => {
      if (disabled || afternoon === isAfternoon) {
        return;
      }

      commit(afternoon ? hours + 12 : hours - 12, minutes);
    },
    [commit, disabled, hours, isAfternoon, minutes],
  );

  // The web keyboard pattern of a radio group: one tab stop, and an arrow
  // key that moves to the other option also chooses it.
  const dayPeriodKeyProps = (
    index: number,
  ): {
    tabIndex: 0 | -1;
    onKeyDown: (event: KeyEventLike) => void;
  } => ({
    tabIndex: (index === 1) === isAfternoon ? 0 : -1,
    onKeyDown: (event) => {
      if (ARROW_KEYS.includes(keyOf(event))) {
        const other = index === 1 ? 0 : 1;

        event.preventDefault?.();
        chooseDayPeriod(other === 1);
        dayPeriodRefs.current[other]?.focus();

        return;
      }

      // Space chooses a radio, and the web presses on it only for a button.
      pressOnSpace(true, () => chooseDayPeriod(index === 1)).onKeyDown?.(event);
    },
  });

  const textColor = disabled ? palette.disabledText : palette.text;

  const renderField = (field: TimePickerField): ReactElement => {
    const isFocused = focused === field;

    return (
      <TextInput
        accessibilityLabel={labels[field]}
        accessibilityState={{disabled}}
        // react-native-web renders `editable={false}` as read-only, which
        // still counts as an active field.
        {...(isWeb() && disabled ? {'aria-disabled': true} : null)}
        editable={!disabled}
        keyboardType="number-pad"
        maxFontSizeMultiplier={maxFontSizeMultiplier}
        maxLength={2}
        onBlur={() => handleBlur(field)}
        onChangeText={(text) => handleChangeText(field, text)}
        onFocus={() => handleFocus(field)}
        ref={field === 'minute' ? minuteRef : undefined}
        returnKeyType="done"
        selectTextOnFocus
        selectionColor={palette.focusedFieldBorder}
        style={[
          FIELD,
          textStyles.field,
          {
            fontFamily: getFontFamilies(false)?.normal,
            backgroundColor: palette.fieldBackground,
            borderColor: isFocused
              ? palette.focusedFieldBorder
              : palette.fieldBorder,
            color: textColor,
            width: fieldWidth,
          },
          isWeb() && WEB_FIELD,
          styles?.field,
          isFocused && styles?.focusedField,
        ]}
        testID={`${testID}-${field}`}
        value={isFocused ? draft : field === 'hour' ? hourText : minuteText}
      />
    );
  };

  const clock = (
    <View key="clock" style={[CLOCK, LEFT_TO_RIGHT]}>
      {format.order
        .filter((segment) => segment !== 'dayPeriod')
        .map((segment, index) => (
          <React.Fragment key={segment}>
            {index > 0 ? (
              <Text
                maxFontSizeMultiplier={maxFontSizeMultiplier}
                style={[
                  textStyles.separator,
                  {
                    fontFamily: getFontFamilies(false)?.normal,
                    color: disabled ? palette.disabledText : palette.separator,
                  },
                  styles?.separator,
                ]}
              >
                {format.separator}
              </Text>
            ) : null}
            {renderField(segment as TimePickerField)}
          </React.Fragment>
        ))}
    </View>
  );

  const dayPeriod =
    format.hourCycle === 'h12' ? (
      <View
        accessibilityLabel={labels.dayPeriod}
        accessibilityRole="radiogroup"
        key="dayPeriod"
        style={[
          DAY_PERIOD,
          {borderColor: palette.fieldBorder},
          styles?.dayPeriod,
        ]}
      >
        {format.dayPeriods.map((word, index) => {
          const afternoon = index === 1;
          const selected = afternoon === isAfternoon;

          return (
            <Pressable
              accessibilityLabel={word}
              accessibilityRole="radio"
              // The aria props, unlike accessibilityState, also reach the web,
              // where a radio without aria-checked is invalid.
              aria-checked={selected}
              aria-disabled={disabled}
              disabled={disabled}
              key={word}
              onPress={() => chooseDayPeriod(afternoon)}
              ref={(node) => {
                dayPeriodRefs.current[index] = node;
              }}
              style={[
                DAY_PERIOD_OPTION,
                {
                  backgroundColor: selected
                    ? palette.selectedBackground
                    : palette.fieldBackground,
                },
                styles?.dayPeriodOption,
                selected && styles?.selectedDayPeriodOption,
              ]}
              testID={`${testID}-${afternoon ? 'pm' : 'am'}`}
              // A disabled option stays out of the tab order and takes no key.
              {...(isWeb() && !disabled ? dayPeriodKeyProps(index) : null)}
            >
              <Text
                maxFontSizeMultiplier={maxFontSizeMultiplier}
                style={[
                  textStyles.dayPeriod,
                  {
                    fontFamily: getFontFamilies(false)?.normal,
                    color: disabled
                      ? palette.disabledText
                      : selected
                        ? palette.selectedText
                        : palette.unselectedText,
                    fontWeight: selected ? '600' : '400',
                  },
                  styles?.dayPeriodText,
                ]}
              >
                {word}
              </Text>
            </Pressable>
          );
        })}
      </View>
    ) : null;

  const dayPeriodFirst =
    format.order.indexOf('dayPeriod') >= 0 &&
    format.order.indexOf('dayPeriod') < format.order.indexOf('hour');

  return (
    <View style={[ROW, style, styles?.container]} testID={testID}>
      {dayPeriodFirst ? [dayPeriod, clock] : [clock, dayPeriod]}
    </View>
  );
}

/**
 * Hour and minute fields, with a day period control where the locale uses a
 * 12-hour clock.
 */
export const TimePicker = React.memo(TimePickerContainer);

export default TimePicker;
