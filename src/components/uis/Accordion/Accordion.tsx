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
  /**
   * The view around one section: its title row and its body. It is applied
   * to every section, not to the accordion as a whole. The outer view takes
   * `style`.
   */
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

/**
 * The text assistive technology reads for a title row. The defaults are
 * English; pass translations.
 */
export type AccordionLabels = {
  /**
   * Names the title row of a section whose `title` is not a string. The
   * default is "Accordion section".
   */
  section?: string;
  /**
   * The hint read on the title row of a closed section. The default is
   * "Double tap to expand".
   */
  expandHint?: string;
  /**
   * The hint read on the title row of an open section. The default is
   * "Double tap to collapse".
   */
  collapseHint?: string;
};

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
   * Identifies the outer view in tests. The title rows are always `title-0`,
   * `title-1` and so on, and the rows below them `body-0`, `body-1`.
   */
  testID?: string;
  /**
   * The sections, in the order they are listed. Each has a `title` and the
   * `items` that show below it while it is open.
   */
  data: AccordionItemDataType<T, K>[];
  /**
   * Style of the view around all the sections. It is the only style that
   * reaches this outer view: `styles.container` styles each section.
   */
  style?: StyleProp<ViewStyle>;
  /**
   * Styles for each part of a section: `container`, `titleContainer`,
   * `titleText`, `itemContainer`, `itemText` and `toggleElement`. Every
   * part, `container` included, belongs to one section and repeats for each.
   */
  styles?: Styles;
  /**
   * The text assistive technology reads for a title row: `section` names a
   * title that is not a string, and `expandHint` and `collapseHint` are the
   * hints of a closed and an open section. Every field left out keeps its
   * English default.
   */
  labels?: AccordionLabels;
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
   * open. It wins over `expandAllOnStart` and `collapseOnStart`, and an empty
   * list starts every section closed.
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

function AccordionContainer<T, K>({
  testID,
  style,
  toggleElementPosition = 'right',
  size = 'medium',
  data,
  collapseOnStart,
  expandAllOnStart,
  defaultExpandedIndexes,
  expandedIndexes,
  onExpandedChange,
  styles,
  labels,
  shouldAnimate,
  animDuration,
  activeOpacity,
  toggleElement,
  renderTitle,
  renderHeader,
  renderItem,
  onPressItem,
}: AccordionProps<T, K>): ReactElement {
  // The sections are built again only when a prop changes. Every prop is
  // named here: a rest object is new on each render and would defeat this.
  const accordionItems = useMemo(
    () =>
      data.map((datum, titleKey) => {
        // Determine if this item should be collapsed on start
        let shouldCollapse: boolean;

        if (defaultExpandedIndexes !== undefined) {
          // An explicit list decides, and an empty one opens nothing.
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
            styles={styles}
            labels={labels}
            shouldAnimate={shouldAnimate}
            animDuration={animDuration}
            activeOpacity={activeOpacity}
            toggleElement={toggleElement}
            renderTitle={renderTitle}
            renderHeader={renderHeader}
            renderItem={renderItem}
            onPressItem={onPressItem}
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
      styles,
      labels,
      shouldAnimate,
      animDuration,
      activeOpacity,
      toggleElement,
      renderTitle,
      renderHeader,
      renderItem,
      onPressItem,
    ],
  );

  return (
    <Container style={style} testID={testID}>
      {accordionItems}
    </Container>
  );
}

AccordionContainer.displayName = 'Accordion';

// Export memoized component for better performance
export const Accordion = React.memo(
  AccordionContainer,
) as typeof AccordionContainer;

export default Accordion;
