import React, {useMemo, type ReactElement} from 'react';
import type {StyleProp, TextStyle, ViewStyle} from 'react-native';
import {View} from 'react-native';
import {styled} from 'kstyled';

import type {AccordionItemDataType} from './AccordionItem';
import {AccordionItem} from './AccordionItem';

const Container = styled(View)`
  flex-direction: column;
`;

type Styles = {
  /** The view around one section: its title row and its body. */
  container?: StyleProp<ViewStyle>;
  /** The pressable title row. It is not used with `renderHeader`. */
  titleContainer?: StyleProp<ViewStyle>;
  /** The title text that is drawn when `title` is a string. */
  titleText?: StyleProp<TextStyle>;
  /** The view around one entry of `items` in the body. */
  itemContainer?: StyleProp<ViewStyle>;
  /** The body text that is drawn when an entry of `items` is a string. */
  itemText?: StyleProp<TextStyle>;
  /** The view around the caret, the one that turns when the section opens. */
  toggleElement?: StyleProp<ViewStyle>;
};

export type AccordionSizeType = 'small' | 'medium' | 'large' | number;

export type AccordionHeaderContext<T> = {
  /** The `title` of the section this header belongs to. */
  title: T;
  /** Whether the section is open right now. */
  expanded: boolean;
  /**
   * Opens the section when it is closed and closes it when it is open. With
   * `expandedIndexes` it only calls `onExpandedChange`.
   */
  toggle: () => void;
};

export type AccordionBaseProps<T = string, K = string> = {
  /**
   * The sections, in the order they are listed. Each has a `title` and the
   * `items` that show below it while it is open.
   */
  data: AccordionItemDataType<T, K>[];
  /** Style of the view around all the sections. */
  style?: StyleProp<ViewStyle>;
  /**
   * Styles for each part of a section: `container`, `titleContainer`,
   * `titleText`, `itemContainer`, `itemText` and `toggleElement`.
   */
  styles?: Styles;
  /**
   * How large the rows and their text are. The title row is at least 40, 48
   * or 56 points tall for `small`, `medium` and `large`. A number is the
   * title font size in points, and the paddings and the caret scale from it.
   */
  size?: AccordionSizeType;
  /**
   * Set it to false to open and close sections without animation. The
   * animation is also skipped when the device asks for reduced motion.
   */
  shouldAnimate?: boolean;
  /**
   * Starts every section closed when true and open when false. It is ignored
   * when `expandAllOnStart` or `defaultExpandedIndexes` is given.
   * @deprecated Use expandAllOnStart instead
   */
  collapseOnStart?: boolean;
  /**
   * Starts every section open. It is read once, when the accordion mounts;
   * without it every section starts closed.
   */
  expandAllOnStart?: boolean;
  /**
   * The positions in `data`, counted from 0, of the sections that start
   * open. A list with at least one position wins over `expandAllOnStart`; an
   * empty list is ignored.
   */
  defaultExpandedIndexes?: number[];
  /**
   * The positions of the open sections, when your state owns them. Pressing
   * a title then only calls `onExpandedChange`, and an empty list closes
   * every section. Leave it undefined to let the accordion keep the state.
   */
  expandedIndexes?: readonly number[];
  /**
   * Called when the user presses a title, with the position of the section
   * and whether it is opening (`true`) or closing (`false`).
   */
  onExpandedChange?: (index: number, expanded: boolean) => void;
  /** How long a section takes to open or close, in milliseconds. */
  animDuration?: number;
  /**
   * The opacity of a title row, and of a pressable body row, while a finger
   * is on it. The default of 1 leaves the row unchanged.
   */
  activeOpacity?: number;
  /** Puts the caret before the title (`left`) or at the far end (`right`). */
  toggleElementPosition?: 'left' | 'right';
  /**
   * Replaces the caret. It still turns half a circle when the section opens.
   * Pass `null` to show no indicator.
   */
  toggleElement?: ReactElement | null;
  /**
   * Draws the title inside the pressable row. A title that is not a string
   * shows nothing without it.
   */
  renderTitle?: (title: T) => ReactElement;
  /**
   * Replaces the whole title row, so the header can hold its own controls
   * such as a menu button. Call `toggle` from the control that opens the
   * section. `toggleElement`, `renderTitle` and the title styles are not used.
   */
  renderHeader?: (context: AccordionHeaderContext<T>) => ReactElement;
  /**
   * Draws one entry of `items`. An entry that is not a string shows nothing
   * without it.
   */
  renderItem?: (body: K) => ReactElement;
  /**
   * Makes every body row pressable and is called with the title of its
   * section and the entry that was pressed. Without it the rows are plain
   * views, which is what a row with its own buttons needs.
   */
  onPressItem?: (title: T | string, body: K | string) => void;
};

export type AccordionProps<T = string, K = string> = AccordionBaseProps<T, K>;

function Accordion<T, K>({
  style,
  toggleElementPosition = 'right',
  size = 'medium',
  data,
  collapseOnStart,
  expandAllOnStart,
  defaultExpandedIndexes,
  expandedIndexes,
  onExpandedChange,
  ...rest
}: AccordionProps<T, K>): ReactElement {
  // Memoize accordion items rendering
  const accordionItems = useMemo(
    () =>
      data.map((datum, titleKey) => {
        // Determine if this item should be collapsed on start
        let shouldCollapse: boolean;

        if (
          defaultExpandedIndexes !== undefined &&
          defaultExpandedIndexes.length > 0
        ) {
          // If defaultExpandedIndexes is provided, use it
          shouldCollapse = !defaultExpandedIndexes.includes(titleKey);
        } else if (expandAllOnStart !== undefined) {
          // If expandAllOnStart is provided, use it
          shouldCollapse = !expandAllOnStart;
        } else if (collapseOnStart !== undefined) {
          // Fallback to deprecated collapseOnStart for backward compatibility
          shouldCollapse = collapseOnStart;
        } else {
          // Default: all items collapsed
          shouldCollapse = true;
        }

        return (
          <AccordionItem
            data={datum}
            key={titleKey}
            testID={`${titleKey}`}
            toggleElementPosition={toggleElementPosition}
            size={size}
            collapseOnStart={shouldCollapse}
            expanded={expandedIndexes?.includes(titleKey)}
            onExpandedChange={(expanded) =>
              onExpandedChange?.(titleKey, expanded)
            }
            {...rest}
          />
        );
      }),
    [
      data,
      toggleElementPosition,
      size,
      collapseOnStart,
      expandAllOnStart,
      defaultExpandedIndexes,
      expandedIndexes,
      onExpandedChange,
      rest,
    ],
  );

  return <Container style={style}>{accordionItems}</Container>;
}

// Export memoized component for better performance
export default React.memo(Accordion) as typeof Accordion;
export {Accordion};
