import React, {
  memo,
  useCallback,
  useMemo,
  useState,
  type ReactElement,
} from 'react';
import type {StyleProp, TextStyle, ViewStyle} from 'react-native';
import {FlatList, Platform, Pressable, StyleSheet, View} from 'react-native';

import {usePressUnderKeyboardDismissal} from '../../../hooks/usePressUnderKeyboardDismissal';
import {useTheme} from '../../../providers/ThemeProvider';
import {growFromContent} from '../../../utils/flex';
import {pressOnSpace} from '../../../utils/keyboard';
import {matchesSearch, searchNeedle} from '../../../utils/search';
import {EditText} from '../EditText/EditText';
import {Icon} from '../Icon/Icon';
import {Typography} from '../Typography/Typography';

export type OptionItem<T extends string | number = string | number> = {
  /** What `onValueChange` reports when this option is pressed. */
  value: T;
  /** The option as it reads in the list. A search compares it. */
  text: string;
  /** Keeps the option in the list, dimmed, and stops it being chosen. */
  disabled?: boolean;
};

export type OptionIndicator = 'check' | 'radio';

export type OptionRowsStyles = {
  /** The search field. */
  search?: StyleProp<ViewStyle>;
  /** One row of the list. */
  option?: StyleProp<ViewStyle>;
  /** The text of one row of the list. */
  optionText?: StyleProp<TextStyle>;
  /** The text shown when no option matches. */
  empty?: StyleProp<TextStyle>;
};

type Props<T extends string | number> = {
  /** Prefix of the ids of the options, the search field and the empty text. */
  idPrefix: string;
  /** The id of the view around the search field and the list. */
  testID?: string;
  values: OptionItem<T>[];
  selectedValue?: T;
  /** Called with every enabled option that is pressed. */
  onPressOption: (item: OptionItem<T>) => void;
  searchable: boolean;
  searchPlaceholder: string;
  emptyText: string;
  indicator: OptionIndicator;
  divided: boolean;
  /** `false` mounts every row in a plain view, for a parent that scrolls. */
  scrollEnabled: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  styles?: OptionRowsStyles;
};

type RowProps<T extends string | number> = {
  item: OptionItem<T>;
  checked: boolean;
  testID: string;
  indicator: OptionIndicator;
  divided: boolean;
  onPressOption: (item: OptionItem<T>) => void;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
};

function Row<T extends string | number>({
  item,
  checked,
  testID,
  indicator,
  divided,
  onPressOption,
  style,
  textStyle,
}: RowProps<T>): ReactElement {
  const {theme} = useTheme();
  const press = item.disabled ? undefined : () => onPressOption(item);
  // An option is pressed right after typing in the search field.
  const underKeyboard = usePressUnderKeyboardDismissal(press);

  return (
    <Pressable
      accessibilityLabel={item.text}
      accessibilityRole="radio"
      accessibilityState={{checked, disabled: !!item.disabled}}
      aria-checked={checked}
      disabled={item.disabled}
      onPress={press}
      style={({pressed}) => [
        baseStyles.option,
        // A line from edge to edge, so the row has square corners.
        divided && {
          borderBottomColor: theme.role.border,
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderRadius: 0,
        },
        pressed && {backgroundColor: theme.role.underlay},
        style,
      ]}
      testID={testID}
      {...pressOnSpace(Platform.OS === 'web', press)}
      {...underKeyboard}
    >
      <Typography.Body2
        numberOfLines={1}
        style={[
          {color: item.disabled ? theme.text.disabled : theme.text.basic},
          growFromContent(textStyle),
          textStyle,
        ]}
      >
        {item.text}
      </Typography.Body2>
      {indicator === 'radio' ? (
        <View
          style={[
            baseStyles.radio,
            {
              borderColor: item.disabled
                ? theme.text.disabled
                : checked
                  ? theme.role.primary
                  : theme.text.placeholder,
            },
          ]}
          testID={`${testID}-radio`}
        >
          {checked ? (
            <View
              style={[
                baseStyles.radioDot,
                {backgroundColor: theme.role.primary},
              ]}
            />
          ) : null}
        </View>
      ) : checked ? (
        <Icon color={theme.role.primary} name="Check" size={18} />
      ) : null}
    </Pressable>
  );
}

const MemoRow = memo(Row) as typeof Row;

/**
 * The rows that `OptionList` shows in place and `Select` shows in its sheet,
 * with the search field above them.
 */
export function OptionRows<T extends string | number>({
  idPrefix,
  testID,
  values,
  selectedValue,
  onPressOption,
  searchable,
  searchPlaceholder,
  emptyText,
  indicator,
  divided,
  scrollEnabled,
  accessibilityLabel,
  style,
  styles,
}: Props<T>): ReactElement {
  const {theme} = useTheme();
  const [query, setQuery] = useState('');
  const needle = searchable ? searchNeedle(query) : '';

  const shown = useMemo(
    () =>
      needle.length === 0
        ? values
        : values.filter((item) =>
            matchesSearch(needle, item.text, String(item.value)),
          ),
    [needle, values],
  );

  const renderItem = useCallback(
    ({item}: {item: OptionItem<T>}) => (
      <MemoRow
        checked={item.value === selectedValue}
        divided={divided}
        indicator={indicator}
        item={item}
        onPressOption={onPressOption}
        style={styles?.option}
        testID={`${idPrefix}-option-${item.value}`}
        textStyle={styles?.optionText}
      />
    ),
    [
      divided,
      idPrefix,
      indicator,
      onPressOption,
      selectedValue,
      styles?.option,
      styles?.optionText,
    ],
  );

  const empty = (
    <Typography.Body3
      style={[baseStyles.empty, {color: theme.text.placeholder}, styles?.empty]}
      testID={`${idPrefix}-empty`}
    >
      {emptyText}
    </Typography.Body3>
  );

  return (
    <View style={[baseStyles.container, style]} testID={testID}>
      {searchable ? (
        <EditText
          accessibilityLabel={searchPlaceholder}
          decoration="boxed"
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
          style={[baseStyles.search, styles?.search]}
          testID={`${idPrefix}-search`}
          textInputProps={{autoCorrect: false, returnKeyType: 'search'}}
          value={query}
        />
      ) : null}
      {scrollEnabled ? (
        <FlatList
          accessibilityLabel={accessibilityLabel}
          data={shown}
          extraData={selectedValue}
          keyExtractor={(item) => String(item.value)}
          // The first press on an option chooses it, with the keyboard open.
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={empty}
          renderItem={renderItem}
          role="radiogroup"
          style={baseStyles.list}
        />
      ) : (
        <View accessibilityLabel={accessibilityLabel} role="radiogroup">
          {shown.length === 0
            ? empty
            : shown.map((item) => (
                <React.Fragment key={String(item.value)}>
                  {renderItem({item})}
                </React.Fragment>
              ))}
        </View>
      )}
    </View>
  );
}

const baseStyles = StyleSheet.create({
  // Gives room up, so that in a sheet of a limited height the list scrolls
  // and the parts around it stay.
  container: {
    flexShrink: 1,
  },
  list: {
    flexShrink: 1,
  },
  search: {
    marginBottom: 8,
  },
  option: {
    alignItems: 'center',
    borderRadius: 8,
    columnGap: 12,
    flexDirection: 'row',
    minHeight: 48,
    paddingHorizontal: 8,
  },
  radio: {
    alignItems: 'center',
    borderRadius: 10,
    borderWidth: 2,
    height: 20,
    justifyContent: 'center',
    width: 20,
  },
  radioDot: {
    borderRadius: 5,
    height: 10,
    width: 10,
  },
  empty: {
    paddingHorizontal: 8,
    paddingVertical: 24,
    textAlign: 'center',
  },
});
