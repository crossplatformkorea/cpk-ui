/**
 * @name OptionList
 *
 * A list of options to choose one from, shown in place.
 */
import React, {useCallback, type ReactElement} from 'react';
import type {StyleProp, ViewStyle} from 'react-native';

import {
  OptionRows,
  type OptionIndicator,
  type OptionItem,
  type OptionRowsStyles,
} from './OptionRows';

export type OptionListItem<T extends string | number = string | number> =
  OptionItem<T>;
export type OptionListIndicator = OptionIndicator;

type Styles = OptionRowsStyles & {
  /** The view around the search field and the list. */
  container?: StyleProp<ViewStyle>;
};

export type OptionListProps<T extends string | number = string | number> = {
  /**
   * Identifies the component in tests. Each option, the search field and
   * the empty text derive theirs from it: `option-list-option-kr`,
   * `option-list-search`, `option-list-empty`.
   */
  testID?: string;
  /** The options, in the order the list shows them. */
  values: OptionListItem<T>[];
  /**
   * The `value` of the chosen option. Keep it in state and update it in
   * `onValueChange`. When it matches no option, none is marked.
   */
  selectedValue?: T;
  /**
   * Called with the `value` of the option the user pressed, including when
   * it is already selected. A disabled option does not call it.
   */
  onValueChange?: (value: T) => void;
  /**
   * Shows a search field above the list. Typing keeps the options whose
   * `text` or `value` contains the words, whatever their case.
   */
  searchable?: boolean;
  /**
   * Placeholder of the search field, which is also its name for assistive
   * technology. Pass a translated string in an application that is not in
   * English.
   */
  searchPlaceholder?: string;
  /**
   * Shown in place of the list when it is empty or no option matches the
   * search. Pass a translated string in an application that is not in
   * English.
   */
  emptyText?: string;
  /**
   * The mark at the end of each row. `check` shows a check on the chosen
   * row only. `radio` shows a circle on every row, filled on the chosen one,
   * which says before any press that one row is chosen at a time.
   */
  indicator?: OptionListIndicator;
  /** Draws a hairline under each row, from edge to edge. */
  divided?: boolean;
  /**
   * `false` stops the list scrolling by itself: it is as tall as its rows,
   * and every row is mounted. Use it for a short list inside the scroll view
   * of a screen, where a list of its own may not be nested.
   */
  scrollEnabled?: boolean;
  /** Says what is being chosen, for assistive technology. */
  accessibilityLabel?: string;
  /**
   * Style of the outer view. `styles.container` is applied after it. The
   * list scrolls inside it, so give it a height or `flex: 1`, unless
   * `scrollEnabled` is `false`.
   */
  style?: StyleProp<ViewStyle>;
  /**
   * Styles for each part: `container`, `search`, `option`, `optionText` and
   * `empty`.
   */
  styles?: Styles;
};

export function OptionList<T extends string | number = string | number>({
  testID = 'option-list',
  values,
  selectedValue,
  onValueChange,
  searchable = false,
  searchPlaceholder = 'Search',
  emptyText = 'No results',
  indicator = 'check',
  divided = false,
  scrollEnabled = true,
  accessibilityLabel,
  style,
  styles,
}: OptionListProps<T>): ReactElement {
  const pressOption = useCallback(
    (item: OptionListItem<T>) => onValueChange?.(item.value),
    [onValueChange],
  );

  return (
    <OptionRows
      accessibilityLabel={accessibilityLabel}
      divided={divided}
      emptyText={emptyText}
      idPrefix={testID}
      indicator={indicator}
      onPressOption={pressOption}
      scrollEnabled={scrollEnabled}
      searchable={searchable}
      searchPlaceholder={searchPlaceholder}
      selectedValue={selectedValue}
      style={[style, styles?.container]}
      styles={styles}
      testID={testID}
      values={values}
    />
  );
}

export default OptionList;
