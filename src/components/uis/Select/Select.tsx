/**
 * @name Select
 *
 * A field that opens a list to choose one value from.
 */
import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactElement,
} from 'react';
import type {StyleProp, TextStyle, ViewStyle} from 'react-native';
import {
  AccessibilityInfo,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';

import {useTheme} from '../../../providers/ThemeProvider';
import {growFromContent} from '../../../utils/flex';
import {keyOf, type KeyEventLike} from '../../../utils/keyboard';
import {BottomSheet} from '../../modals/BottomSheet/BottomSheet';
import {Button} from '../Button/Button';
import {Icon} from '../Icon/Icon';
import {OptionRows} from '../OptionList/OptionRows';
import {Typography} from '../Typography/Typography';

export type SelectItem<T extends string | number = string | number> = {
  /** What `onValueChange` reports when this option is chosen. */
  value: T;
  /**
   * The option as it reads in the list and, once chosen, in the field. A
   * search compares it.
   */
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
  /** The search field above the list. */
  search?: StyleProp<ViewStyle>;
  /** The text shown when no option matches the search. */
  empty?: StyleProp<TextStyle>;
};

export type SelectProps<T extends string | number = string | number> = {
  /**
   * Identifies the component in tests. The field, the sheet and each option
   * derive theirs from it: `select-field`, `select-sheet`, `select-option-kr`.
   * So do the search field, the empty text and the button of `confirmText`:
   * `select-search`, `select-empty`, `select-confirm`.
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
  /**
   * Shows a search field above the list, for a list too long to scan.
   * Typing keeps the options whose `text` or `value` contains the words,
   * whatever their case.
   */
  searchable?: boolean;
  /**
   * Placeholder of the search field, which is also its name for assistive
   * technology. Pass a translated string in an application that is not in
   * English.
   */
  searchPlaceholder?: string;
  /**
   * Shown in place of the list when no option matches the search. Pass a
   * translated string in an application that is not in English.
   */
  emptyText?: string;
  /**
   * The text of a button below the list. With it, pressing an option only
   * marks it: the button closes the list and reports the marked option, and
   * closing the list any other way keeps the value there was.
   */
  confirmText?: string;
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
   * `option`, `optionText`, `search` and `empty`.
   */
  styles?: Styles;
};

export function Select<T extends string | number = string | number>({
  testID = 'select',
  values,
  selectedValue,
  onValueChange,
  searchable = false,
  searchPlaceholder = 'Search',
  emptyText = 'No results',
  confirmText,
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
  // The option marked in an open list that has a confirm button.
  const [marked, setMarked] = useState(selectedValue);

  const selected = values.find((item) => item.value === selectedValue);
  const name = accessibilityLabel ?? label;
  const confirms = confirmText !== undefined;

  // iOS has no live regions, so the message is announced when it appears.
  useEffect(() => {
    if (Platform.OS === 'ios' && error) {
      AccessibilityInfo.announceForAccessibility(error);
    }
  }, [error]);

  const choose = useCallback(
    (value: T | undefined): void => {
      setOpen(false);

      if (value !== undefined && value !== selectedValue) {
        onValueChange?.(value);
      }
    },
    [onValueChange, selectedValue],
  );

  const pressOption = useCallback(
    (item: SelectItem<T>): void => {
      if (confirms) {
        setMarked(item.value);

        return;
      }

      choose(item.value);
    },
    [choose, confirms],
  );

  const openList = (): void => {
    if (disabled) {
      return;
    }

    // Every opening starts from the value there is.
    setMarked(selectedValue);
    setOpen(true);
  };

  // react-native-web opens the field on Enter only. A combobox also opens on
  // Space and on the up and down arrows. Space opens it when it is let go: the
  // list takes the focus, and a Space still held down would press what it
  // lands on.
  const spaceIsDown = useRef(false);
  const onKeyDown = (event: KeyEventLike): void => {
    const key = keyOf(event);

    if (key === ' ' || key === 'ArrowDown' || key === 'ArrowUp') {
      event.preventDefault?.();

      if (key === ' ') {
        spaceIsDown.current = true;
      } else {
        openList();
      }
    }
  };
  const onKeyUp = (event: KeyEventLike): void => {
    if (keyOf(event) === ' ' && spaceIsDown.current) {
      spaceIsDown.current = false;
      openList();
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
        onPress={openList}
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
        {...(Platform.OS === 'web'
          ? {'aria-invalid': error ? true : undefined, onKeyDown, onKeyUp}
          : null)}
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
            growFromContent(styles?.text),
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
      {/*
        The live region is there before the message, because a region that
        arrives together with its text is not reliably announced. While it is
        empty it takes no part in the layout.
      */}
      <View
        accessibilityLiveRegion="polite"
        collapsable={false}
        style={error ? null : baseStyles.outOfFlow}
      >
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
      </View>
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
        <OptionRows
          accessibilityLabel={name}
          divided={false}
          emptyText={emptyText}
          idPrefix={testID}
          indicator="check"
          onPressOption={pressOption}
          scrollEnabled
          searchable={searchable}
          searchPlaceholder={searchPlaceholder}
          selectedValue={confirms ? marked : selectedValue}
          styles={styles}
          values={values}
        />
        {confirms ? (
          <Button
            onPress={() => choose(marked)}
            style={baseStyles.confirm}
            testID={`${testID}-confirm`}
            text={confirmText}
          />
        ) : null}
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
  error: {
    marginTop: 4,
  },
  outOfFlow: {
    position: 'absolute',
  },
  title: {
    marginBottom: 8,
  },
  confirm: {
    marginTop: 12,
  },
});

export default Select;
