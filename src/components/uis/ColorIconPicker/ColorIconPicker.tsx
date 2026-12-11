/**
 * @name ColorIconPicker
 *
 * A row of color swatches and a grid of icons to choose one of each from.
 */
import React, {
  memo,
  useCallback,
  useMemo,
  useRef,
  useState,
  type ReactElement,
} from 'react';
import type {StyleProp, TextStyle, ViewStyle} from 'react-native';
import {Platform, Pressable, ScrollView, StyleSheet, View} from 'react-native';

import {usePressUnderKeyboardDismissal} from '../../../hooks/usePressUnderKeyboardDismissal';
import {useTheme} from '../../../providers/ThemeProvider';
import {contrastRatio} from '../../../utils/contrast';
import {DISABLED_OPACITY} from '../../../utils/disabled';
import {pressOnSpace} from '../../../utils/keyboard';
import {matchesSearch, searchNeedle} from '../../../utils/search';
import {BottomSheet} from '../../modals/BottomSheet/BottomSheet';
import {Button} from '../Button/Button';
import {EditText} from '../EditText/EditText';
import {Icon, iconList, type IconName} from '../Icon/Icon';
import {SelectionFeedback} from '../SelectionFeedback/SelectionFeedback';
import {Typography} from '../Typography/Typography';

export type ColorIconPickerColor<C extends string = string> = {
  /** What `onValueChange` reports as `color` when this swatch is chosen. */
  value: C;
  /** The color the swatch is filled with. */
  color: string;
  /** Names the swatch for assistive technology, such as "Red". */
  accessibilityLabel: string;
};

export type ColorIconPickerIcon<I extends string = string> = {
  /** What `onValueChange` reports as `icon` when this cell is chosen. */
  value: I;
  /**
   * The icon the cell draws. Leave it out when `value` is itself the name of
   * an icon. A name that is not an icon draws a question mark.
   */
  icon?: IconName;
  /** The text under the icon, which a search compares with `value`. */
  label: string;
  /**
   * The heading the icon is listed under. Groups come in the order in which
   * their first icon appears. Icons without one are listed without a heading.
   */
  group?: string;
};

export type ColorIconPickerValue<
  C extends string = string,
  I extends string = string,
> = {
  /** The `value` of the chosen swatch. */
  color?: C;
  /** The `value` of the chosen icon. */
  icon?: I;
};

type Styles = {
  /** The view around the swatches, the search field and the icons. */
  container?: StyleProp<ViewStyle>;
  /** The row of swatches. */
  colors?: StyleProp<ViewStyle>;
  /** The filled circle of one swatch. */
  swatch?: StyleProp<ViewStyle>;
  /** The search field. */
  search?: StyleProp<ViewStyle>;
  /** The heading of one group of icons. */
  groupLabel?: StyleProp<TextStyle>;
  /** The wrapping row of cells of one group. */
  grid?: StyleProp<ViewStyle>;
  /** One cell: an icon above its label. */
  cell?: StyleProp<ViewStyle>;
  /** The label of one cell. */
  cellLabel?: StyleProp<TextStyle>;
  /** The text shown when no icon matches the search. */
  empty?: StyleProp<TextStyle>;
};

type CommonProps<C extends string, I extends string> = {
  /**
   * Identifies the component in tests. Each swatch, each icon, the search
   * field and the empty text derive theirs from it:
   * `color-icon-picker-color-red`, `color-icon-picker-icon-Coffee`,
   * `color-icon-picker-search`, `color-icon-picker-empty`. In a sheet the
   * sheet and its two buttons are `color-icon-picker-sheet`,
   * `color-icon-picker-apply` and `color-icon-picker-cancel`.
   */
  testID?: string;
  /** The swatches, in order. Leave it out for a picker of icons only. */
  colors?: ColorIconPickerColor<C>[];
  /**
   * The icons, in order. Leave it out for a picker of colors only. Every
   * cell is mounted, so pass the set an app offers, a few hundred at most,
   * not every icon there is.
   */
  icons?: ColorIconPickerIcon<I>[];
  /**
   * The chosen color and icon. Keep it in state and update it in
   * `onValueChange`. The chosen icon is drawn on a circle of the chosen
   * color, or of the primary color when there is none.
   */
  value: ColorIconPickerValue<C, I>;
  /**
   * Called with the whole value, the color and the icon. In place it is
   * called on every press of a swatch or an icon. In a sheet it is called
   * once, when the user applies the choice.
   */
  onValueChange?: (value: ColorIconPickerValue<C, I>) => void;
  /**
   * Shows a search field above the icons. Typing keeps the icons whose
   * `label` or `value` contains the words, whatever their case.
   */
  searchable?: boolean;
  /**
   * Placeholder of the search field, which is also its name for assistive
   * technology. Pass a translated string in an application that is not in
   * English.
   */
  searchPlaceholder?: string;
  /**
   * Shown in place of the icons when none matches the search. Pass a
   * translated string in an application that is not in English.
   */
  emptyText?: string;
  /**
   * Names the row of swatches for assistive technology. Pass a translated
   * string in an application that is not in English.
   */
  colorsLabel?: string;
  /**
   * Names the icons for assistive technology. Pass a translated string in
   * an application that is not in English.
   */
  iconsLabel?: string;
  /** Stops every swatch and icon from being pressed and dims the picker. */
  disabled?: boolean;
  /** Style of the outer view. `styles.container` is applied after it. */
  style?: StyleProp<ViewStyle>;
  /**
   * Styles for each part: `container`, `colors`, `swatch`, `search`,
   * `groupLabel`, `grid`, `cell`, `cellLabel` and `empty`.
   */
  styles?: Styles;
};

export type ColorIconPickerPresentation = 'inline' | 'modal';

export type ColorIconPickerProps<
  C extends string = string,
  I extends string = string,
> = CommonProps<C, I> & {
  /**
   * `inline`, the default, draws the picker in place: every press reports
   * the new value at once. It does not scroll, so put it in the scroll view
   * of the screen. `modal` opens it in a sheet with a title and two buttons:
   * the presses change a draft, which Apply reports and Cancel drops.
   */
  presentation?: ColorIconPickerPresentation;
  /** `modal` only: whether the sheet is open. */
  visible?: boolean;
  /**
   * `modal` only: called when the sheet should close: after Apply, on
   * Cancel, and on a press outside the sheet. Set `visible` to `false` in
   * response.
   */
  onDismiss?: () => void;
  /**
   * `modal` only: the title of the sheet, which is also its name for
   * assistive technology.
   */
  title?: string;
  /**
   * `modal` only: the text of the button that reports the draft. Pass a
   * translated string in an application that is not in English.
   */
  applyText?: string;
  /**
   * `modal` only: the text of the button that drops the draft. Pass a
   * translated string in an application that is not in English.
   */
  cancelText?: string;
};

/** The narrowest a cell gets: a common word of a label fits on one line. */
const MIN_CELL_WIDTH = 74;
const CELL_GAP = 8;
const SWATCH_SIZE = 28;

const iconNames: ReadonlySet<string> = new Set(iconList);

const isIconName = (name: string): name is IconName => iconNames.has(name);

/** The contrast a graphic needs against what is behind it. */
const MIN_GRAPHIC_CONTRAST = 3;

/**
 * What is drawn on a fill of `color`: white while it can be made out there,
 * else black. A color that cannot be read as one takes white.
 */
const inkOn = (color: string): string =>
  (contrastRatio(color, '#FFFFFF') ?? MIN_GRAPHIC_CONTRAST) >=
  MIN_GRAPHIC_CONTRAST
    ? '#FFFFFF'
    : '#000000';

/** The icon a cell draws: the one it names, else its value, else a question mark. */
const glyphOf = (icon: IconName | undefined, value: string): IconName =>
  icon ?? (isIconName(value) ? value : 'Question');

/**
 * The width of each cell in a row `rowWidth` points wide: as many cells as
 * fit at the minimum width, sharing the row equally. The minimum width while
 * the row is not measured.
 */
function iconCellWidth(rowWidth: number | undefined): number {
  if (!rowWidth || rowWidth <= 0) return MIN_CELL_WIDTH;

  const columns = Math.max(
    1,
    Math.floor((rowWidth + CELL_GAP) / (MIN_CELL_WIDTH + CELL_GAP)),
  );

  return Math.floor((rowWidth - CELL_GAP * (columns - 1)) / columns);
}

/**
 * How a label fits its cell. One word in Latin letters shrinks to stay
 * whole on one line: on two lines it would break inside the word. Labels of
 * several words, and scripts that may break anywhere, take two lines. So
 * does every label on the web, where text cannot shrink to fit.
 */
const labelFit = (
  label: string,
): {
  numberOfLines: number;
  adjustsFontSizeToFit?: true;
  minimumFontScale?: number;
} =>
  Platform.OS === 'web' || /\s/.test(label.trim()) || !/[A-Za-zÀ-ɏ]/.test(label)
    ? {numberOfLines: 2}
    : {adjustsFontSizeToFit: true, minimumFontScale: 0.7, numberOfLines: 1};

type SwatchProps = {
  testID: string;
  value: string;
  color: string;
  accessibilityLabel: string;
  checked: boolean;
  disabled: boolean;
  borderColor: string;
  onSelect: (value: string) => void;
  style?: StyleProp<ViewStyle>;
};

const Swatch = memo(function Swatch({
  testID,
  value,
  color,
  accessibilityLabel,
  checked,
  disabled,
  borderColor,
  onSelect,
  style,
}: SwatchProps): ReactElement {
  const press = disabled ? undefined : () => onSelect(value);
  // A swatch or an icon is pressed right after typing in the search field.
  const underKeyboard = usePressUnderKeyboardDismissal(press);

  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="radio"
      accessibilityState={{checked, disabled}}
      aria-checked={checked}
      disabled={disabled}
      onPress={press}
      style={({pressed}) => [
        baseStyles.swatchTarget,
        pressed && baseStyles.pressed,
      ]}
      testID={testID}
      {...pressOnSpace(Platform.OS === 'web', press)}
      {...underKeyboard}
    >
      <SelectionFeedback
        active={checked}
        selection={checked ? value : undefined}
        style={[
          baseStyles.swatch,
          {backgroundColor: color, borderColor},
          style,
        ]}
        variant="pop"
      >
        {checked ? <Icon color={inkOn(color)} name="Check" size={16} /> : null}
      </SelectionFeedback>
    </Pressable>
  );
});

type CellProps = {
  testID: string;
  value: string;
  icon: IconName;
  label: string;
  checked: boolean;
  disabled: boolean;
  width: number;
  /** The fill behind the icon of a chosen cell. */
  accent: string;
  textColor: string;
  labelColor: string;
  underlayColor: string;
  onSelect: (value: string) => void;
  style?: StyleProp<ViewStyle>;
  labelStyle?: StyleProp<TextStyle>;
};

const Cell = memo(function Cell({
  testID,
  value,
  icon,
  label,
  checked,
  disabled,
  width,
  accent,
  textColor,
  labelColor,
  underlayColor,
  onSelect,
  style,
  labelStyle,
}: CellProps): ReactElement {
  const press = disabled ? undefined : () => onSelect(value);
  // A swatch or an icon is pressed right after typing in the search field.
  const underKeyboard = usePressUnderKeyboardDismissal(press);

  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="radio"
      accessibilityState={{checked, disabled}}
      aria-checked={checked}
      disabled={disabled}
      onPress={press}
      style={({pressed}) => [
        baseStyles.cell,
        {width},
        pressed && {backgroundColor: underlayColor},
        style,
      ]}
      testID={testID}
      {...pressOnSpace(Platform.OS === 'web', press)}
      {...underKeyboard}
    >
      <SelectionFeedback
        active={checked}
        selection={checked ? value : undefined}
        style={[baseStyles.glyph, checked && {backgroundColor: accent}]}
        testID={`${testID}-glyph`}
      >
        <Icon
          // Whatever the color, the icon on it can be read.
          color={checked ? inkOn(accent) : textColor}
          name={icon}
          size={22}
        />
      </SelectionFeedback>
      <Typography.Body4
        {...labelFit(label)}
        // The cell does not grow with its label.
        maxFontSizeMultiplier={1.25}
        style={[
          baseStyles.cellLabel,
          {color: checked ? textColor : labelColor},
          labelStyle,
        ]}
      >
        {label}
      </Typography.Body4>
    </Pressable>
  );
});

type FieldsProps<C extends string, I extends string> = Pick<
  CommonProps<C, I>,
  'colors' | 'icons' | 'value' | 'style' | 'styles'
> & {
  testID: string;
  onValueChange: (value: ColorIconPickerValue<C, I>) => void;
  searchable: boolean;
  searchPlaceholder: string;
  emptyText: string;
  colorsLabel: string;
  iconsLabel: string;
  disabled: boolean;
};

function Fields<C extends string, I extends string>({
  testID,
  colors,
  icons,
  value,
  onValueChange,
  searchable,
  searchPlaceholder,
  emptyText,
  colorsLabel,
  iconsLabel,
  disabled,
  style,
  styles,
}: FieldsProps<C, I>): ReactElement {
  const {theme} = useTheme();
  const [query, setQuery] = useState('');
  const [width, setWidth] = useState<number>();
  const needle = searchable ? searchNeedle(query) : '';

  // The cells are memoized, so what they call has to stay the same function
  // while the value around them changes.
  const latest = useRef({colors, icons, value, onValueChange});
  latest.current = {colors, icons, value, onValueChange};

  const selectColor = useCallback((pressed: string): void => {
    const {colors: all, value: now, onValueChange: report} = latest.current;
    const color = all?.find((item) => item.value === pressed)?.value;

    if (color !== undefined) report({...now, color});
  }, []);
  const selectIcon = useCallback((pressed: string): void => {
    const {icons: all, value: now, onValueChange: report} = latest.current;
    const icon = all?.find((item) => item.value === pressed)?.value;

    if (icon !== undefined) report({...now, icon});
  }, []);

  const groups = useMemo(() => {
    const order: (string | undefined)[] = [];
    const byGroup = new Map<string | undefined, ColorIconPickerIcon<I>[]>();

    for (const item of icons ?? []) {
      if (!matchesSearch(needle, item.label, item.value)) continue;

      const known = byGroup.get(item.group);

      if (known) {
        known.push(item);
      } else {
        byGroup.set(item.group, [item]);
        order.push(item.group);
      }
    }

    return order.map((group) => ({group, items: byGroup.get(group) ?? []}));
  }, [icons, needle]);

  const accent =
    colors?.find((item) => item.value === value.color)?.color ??
    theme.role.primary;
  const cellWidth = iconCellWidth(width);

  return (
    <View
      // Dimmed text is not meant to be read; this says so to the web too.
      aria-disabled={disabled || undefined}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      style={[
        baseStyles.container,
        disabled && baseStyles.disabled,
        style,
        styles?.container,
      ]}
      testID={testID}
    >
      {colors?.length ? (
        <View
          accessibilityLabel={colorsLabel}
          role="radiogroup"
          style={[baseStyles.colors, styles?.colors]}
          testID={`${testID}-colors`}
        >
          {colors.map((item) => (
            <Swatch
              accessibilityLabel={item.accessibilityLabel}
              borderColor={theme.role.border}
              checked={item.value === value.color}
              color={item.color}
              disabled={disabled}
              key={item.value}
              onSelect={selectColor}
              style={styles?.swatch}
              testID={`${testID}-color-${item.value}`}
              value={item.value}
            />
          ))}
        </View>
      ) : null}
      {icons && searchable ? (
        <EditText
          accessibilityLabel={searchPlaceholder}
          decoration="boxed"
          editable={!disabled}
          hideCounter
          onChangeText={setQuery}
          placeholder={searchPlaceholder}
          startElement={
            <Icon
              color={theme.text.placeholder}
              name="MagnifyingGlass"
              size={18}
            />
          }
          style={styles?.search}
          testID={`${testID}-search`}
          textInputProps={{autoCorrect: false, returnKeyType: 'search'}}
          value={query}
        />
      ) : null}
      {icons ? (
        <View
          accessibilityLabel={iconsLabel}
          role="radiogroup"
          style={baseStyles.groups}
          testID={`${testID}-icons`}
        >
          {groups.length === 0 ? (
            <Typography.Body3
              style={[
                baseStyles.empty,
                {color: theme.text.placeholder},
                styles?.empty,
              ]}
              testID={`${testID}-empty`}
            >
              {emptyText}
            </Typography.Body3>
          ) : null}
          {groups.map(({group, items}) => (
            <View key={group ?? ''} style={baseStyles.group}>
              {group ? (
                <View style={baseStyles.groupHeading}>
                  <Typography.Body3
                    style={[{color: theme.text.label}, styles?.groupLabel]}
                  >
                    {group}
                  </Typography.Body3>
                  <View
                    style={[
                      baseStyles.groupLine,
                      {backgroundColor: theme.role.border},
                    ]}
                  />
                </View>
              ) : null}
              <View style={[baseStyles.grid, styles?.grid]}>
                {items.map((item) => (
                  <Cell
                    accent={accent}
                    checked={item.value === value.icon}
                    disabled={disabled}
                    icon={glyphOf(item.icon, item.value)}
                    key={item.value}
                    label={item.label}
                    labelColor={theme.text.label}
                    labelStyle={styles?.cellLabel}
                    onSelect={selectIcon}
                    style={styles?.cell}
                    testID={`${testID}-icon-${item.value}`}
                    textColor={theme.text.basic}
                    underlayColor={theme.role.underlay}
                    value={item.value}
                    width={cellWidth}
                  />
                ))}
              </View>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

type SheetProps<C extends string, I extends string> = Omit<
  FieldsProps<C, I>,
  'onValueChange'
> & {
  onValueChange: (value: ColorIconPickerValue<C, I>) => void;
  onDismiss: () => void;
  title?: string;
  applyText: string;
  cancelText: string;
};

// Mounted while the sheet is open, so every opening starts a new draft.
function SheetContent<C extends string, I extends string>({
  testID,
  value,
  onValueChange,
  onDismiss,
  title,
  applyText,
  cancelText,
  ...fields
}: SheetProps<C, I>): ReactElement {
  const [draft, setDraft] = useState(value);

  return (
    <>
      {title ? (
        <Typography.Heading5 style={baseStyles.title}>
          {title}
        </Typography.Heading5>
      ) : null}
      <ScrollView
        contentContainerStyle={baseStyles.sheetContent}
        // The first press on a cell chooses it, with the keyboard open.
        keyboardShouldPersistTaps="handled"
        style={baseStyles.sheetScroll}
      >
        <Fields
          {...fields}
          onValueChange={setDraft}
          testID={testID}
          value={draft}
        />
      </ScrollView>
      <View style={baseStyles.actions}>
        <Button
          onPress={onDismiss}
          style={baseStyles.action}
          testID={`${testID}-cancel`}
          text={cancelText}
          type="outlined"
        />
        <Button
          onPress={() => {
            onValueChange(draft);
            onDismiss();
          }}
          style={baseStyles.action}
          testID={`${testID}-apply`}
          text={applyText}
        />
      </View>
    </>
  );
}

export function ColorIconPicker<
  C extends string = string,
  I extends string = string,
>({
  testID = 'color-icon-picker',
  colors,
  icons,
  value,
  onValueChange,
  searchable = false,
  searchPlaceholder = 'Search icons',
  emptyText = 'No results',
  colorsLabel = 'Color',
  iconsLabel = 'Icon',
  disabled = false,
  style,
  styles,
  presentation = 'inline',
  visible = false,
  onDismiss,
  title,
  applyText = 'Apply',
  cancelText = 'Cancel',
}: ColorIconPickerProps<C, I>): ReactElement {
  const report = useCallback(
    (next: ColorIconPickerValue<C, I>) => onValueChange?.(next),
    [onValueChange],
  );
  const dismiss = useCallback(() => onDismiss?.(), [onDismiss]);
  const fields = {
    colors,
    colorsLabel,
    disabled,
    emptyText,
    icons,
    iconsLabel,
    searchPlaceholder,
    searchable,
    style,
    styles,
    testID,
    value,
  };

  if (presentation !== 'modal') {
    return <Fields {...fields} onValueChange={report} />;
  }

  return (
    <BottomSheet
      accessibilityLabel={title}
      onDismiss={dismiss}
      testID={`${testID}-sheet`}
      visible={visible}
    >
      <SheetContent
        {...fields}
        applyText={applyText}
        cancelText={cancelText}
        onDismiss={dismiss}
        onValueChange={report}
        title={title}
      />
    </BottomSheet>
  );
}

const baseStyles = StyleSheet.create({
  container: {
    rowGap: 20,
  },
  disabled: {
    opacity: DISABLED_OPACITY,
  },
  pressed: {
    opacity: 0.6,
  },
  colors: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  // 44 points to press, around a smaller circle.
  swatchTarget: {
    alignItems: 'center',
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  swatch: {
    alignItems: 'center',
    borderRadius: SWATCH_SIZE / 2,
    borderWidth: StyleSheet.hairlineWidth,
    height: SWATCH_SIZE,
    justifyContent: 'center',
    width: SWATCH_SIZE,
  },
  groups: {
    rowGap: 20,
  },
  group: {
    rowGap: 12,
  },
  groupHeading: {
    alignItems: 'center',
    columnGap: 12,
    flexDirection: 'row',
  },
  groupLine: {
    flexGrow: 1,
    height: StyleSheet.hairlineWidth,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: CELL_GAP,
  },
  cell: {
    alignItems: 'center',
    borderRadius: 12,
    justifyContent: 'center',
    minHeight: 76,
    paddingHorizontal: 2,
    paddingVertical: 8,
    rowGap: 6,
  },
  // The circle the chosen color fills.
  glyph: {
    alignItems: 'center',
    borderRadius: 20,
    height: 40,
    justifyContent: 'center',
    width: 40,
  },
  cellLabel: {
    textAlign: 'center',
    width: '100%',
  },
  empty: {
    paddingVertical: 24,
    textAlign: 'center',
  },
  title: {
    marginBottom: 12,
  },
  sheetScroll: {
    flexShrink: 1,
  },
  sheetContent: {
    paddingBottom: 4,
  },
  actions: {
    columnGap: 12,
    flexDirection: 'row',
    marginTop: 12,
  },
  action: {
    flexBasis: 0,
    flexGrow: 1,
  },
});

export default ColorIconPicker;
