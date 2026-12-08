/**
 * @name Select
 *
 * A field that opens a list to choose one value from.
 */
import React, {useState, type ReactElement} from 'react';
import type {StyleProp, TextStyle, ViewStyle} from 'react-native';
import {FlatList, Platform, Pressable, StyleSheet, View} from 'react-native';

import {useTheme} from '../../../providers/ThemeProvider';
import {BottomSheet} from '../../modals/BottomSheet/BottomSheet';
import {Icon} from '../Icon/Icon';
import {Typography} from '../Typography/Typography';

export type SelectItem<T extends string | number = string | number> = {
  /** What `onValueChange` reports when this option is chosen. */
  value: T;
  /** The option as it reads in the list and, once chosen, in the field. */
  text: string;
  /** Keeps the option in the list, dimmed, and stops it being chosen. */
  disabled?: boolean;
};

type Styles = {
  /** The view around the label, the field and the error. */
  container?: StyleProp<ViewStyle>;
  /** The label above the field. */
  label?: StyleProp<TextStyle>;
  /** The pressable row with the value and the caret. */
  field?: StyleProp<ViewStyle>;
  /** The selected value, or the placeholder, in the field. */
  text?: StyleProp<TextStyle>;
  /** The error message below the field. */
  error?: StyleProp<TextStyle>;
  /** One row of the list. */
  option?: StyleProp<ViewStyle>;
  /** The text of one row of the list. */
  optionText?: StyleProp<TextStyle>;
};

export type SelectProps<T extends string | number = string | number> = {
  /**
   * Identifies the component in tests. The field, the sheet and each option
   * derive theirs from it: `select-field`, `select-sheet`, `select-option-kr`.
   */
  testID?: string;
  /** The options, in the order the list shows them. */
  values: SelectItem<T>[];
  /**
   * The `value` of the chosen option. Leave it undefined to show the
   * placeholder.
   */
  selectedValue?: T;
  /**
   * Called with the `value` of the option the user chose, after the list
   * closes. Choosing the option that is already selected does not call it.
   */
  onValueChange?: (value: T) => void;
  /** Shown above the field and as the title of the list. */
  label?: string;
  /** Shown in the field while nothing is selected. */
  placeholder?: string;
  /** A message below the field. It also turns the field's line red. */
  error?: string;
  /** Dims the field and stops the list from opening. */
  disabled?: boolean;
  /** Names the field for assistive technology when there is no `label`. */
  accessibilityLabel?: string;
  /** Style of the outer view. `styles.container` is applied after it. */
  style?: StyleProp<ViewStyle>;
  /**
   * Styles for each part: `container`, `label`, `field`, `text`, `error`,
   * `option` and `optionText`.
   */
  styles?: Styles;
};

export function Select<T extends string | number = string | number>({
  testID = 'select',
  values,
  selectedValue,
  onValueChange,
  label,
  placeholder,
  error,
  disabled = false,
  accessibilityLabel,
  style,
  styles,
}: SelectProps<T>): ReactElement {
  const {theme} = useTheme();
  const [open, setOpen] = useState(false);

  const selected = values.find((item) => item.value === selectedValue);
  const name = accessibilityLabel ?? label;

  const choose = (item: SelectItem<T>): void => {
    setOpen(false);

    if (item.value !== selectedValue) {
      onValueChange?.(item.value);
    }
  };

  return (
    <View style={[style, styles?.container]} testID={testID}>
      {label ? (
        <Typography.Body3
          // The label of a disabled field is inactive with it. On the web
          // nothing else ties the dimmed text to the field's state.
          {...(Platform.OS === 'web' && disabled
            ? {'aria-disabled': true}
            : null)}
          style={[
            {color: disabled ? theme.text.disabled : theme.text.label},
            baseStyles.label,
            styles?.label,
          ]}
        >
          {label}
        </Typography.Body3>
      ) : null}
      <Pressable
        accessibilityLabel={name}
        accessibilityRole="combobox"
        accessibilityState={{disabled, expanded: open}}
        accessibilityValue={{text: selected?.text ?? placeholder}}
        // react-native-web reads the aria props, not the two props above.
        aria-expanded={open}
        aria-haspopup="dialog"
        disabled={disabled}
        onPress={() => setOpen(true)}
        style={({pressed}) => [
          baseStyles.field,
          {
            borderBottomColor: error
              ? theme.text.validation
              : theme.role.border,
            opacity: pressed ? 0.6 : 1,
          },
          styles?.field,
        ]}
        testID={`${testID}-field`}
      >
        <Typography.Body2
          numberOfLines={1}
          style={[
            {
              color: disabled
                ? theme.text.disabled
                : selected
                  ? theme.text.basic
                  : theme.text.placeholder,
            },
            baseStyles.text,
            styles?.text,
          ]}
        >
          {selected?.text ?? placeholder ?? ''}
        </Typography.Body2>
        <Icon
          color={disabled ? theme.text.disabled : theme.text.placeholder}
          name="CaretDown"
          size={16}
        />
      </Pressable>
      {error ? (
        <Typography.Body4
          style={[
            {color: theme.text.validation},
            baseStyles.error,
            styles?.error,
          ]}
        >
          {error}
        </Typography.Body4>
      ) : null}
      <BottomSheet
        accessibilityLabel={name}
        onDismiss={() => setOpen(false)}
        testID={`${testID}-sheet`}
        visible={open}
      >
        {label ? (
          <Typography.Heading5 style={baseStyles.title}>
            {label}
          </Typography.Heading5>
        ) : null}
        <FlatList
          accessibilityLabel={name}
          data={values}
          keyExtractor={(item) => String(item.value)}
          renderItem={({item}) => {
            const checked = item.value === selectedValue;

            return (
              <Pressable
                accessibilityLabel={item.text}
                accessibilityRole="radio"
                accessibilityState={{checked, disabled: !!item.disabled}}
                aria-checked={checked}
                disabled={item.disabled}
                onPress={() => choose(item)}
                style={({pressed}) => [
                  baseStyles.option,
                  pressed && {backgroundColor: theme.role.underlay},
                  styles?.option,
                ]}
                testID={`${testID}-option-${item.value}`}
              >
                <Typography.Body2
                  numberOfLines={1}
                  style={[
                    {
                      color: item.disabled
                        ? theme.text.disabled
                        : theme.text.basic,
                    },
                    baseStyles.text,
                    styles?.optionText,
                  ]}
                >
                  {item.text}
                </Typography.Body2>
                {checked ? (
                  <Icon color={theme.role.primary} name="Check" size={18} />
                ) : null}
              </Pressable>
            );
          }}
          role="radiogroup"
        />
      </BottomSheet>
    </View>
  );
}

const baseStyles = StyleSheet.create({
  label: {
    marginBottom: 4,
  },
  field: {
    alignItems: 'center',
    borderBottomWidth: 1,
    columnGap: 8,
    flexDirection: 'row',
    minHeight: 44,
  },
  // Not `flex: 1`, which starts from no width: a field that nothing stretches
  // is then as wide as its text.
  text: {
    flexGrow: 1,
    flexShrink: 1,
  },
  error: {
    marginTop: 4,
  },
  title: {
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
});

export default Select;
