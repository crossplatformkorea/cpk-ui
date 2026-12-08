import React, {useCallback, useMemo, useRef, type ReactElement} from 'react';
import {
  Platform,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import {FlashList, type FlashListRef} from '@shopify/flash-list';
import {
  DraxHandle,
  DraxProvider,
  SortableContainer,
  SortableItem,
  useSortableList,
} from 'react-native-drax';
import {useTheme} from '../../../providers/ThemeProvider';
import {Icon} from '../Icon/Icon';

export interface ReorderableListItem<T> {
  /** The entry of `data` this row shows. */
  item: T;
  /** The position of the row in the list, counted from 0. */
  index: number;
  /**
   * The handle to place inside the row. A drag starts only from it, so the
   * other controls of the row keep working. It is `null` while the list is
   * `disabled`.
   */
  dragHandle: ReactElement | null;
}

export interface ReorderableListProps<T> {
  /**
   * The items, in the order the list shows them. The list does not keep an
   * order of its own: give back the list that `onReorder` reports.
   */
  data: T[];
  /**
   * A stable identity for an item, such as its id in your data. Do not build
   * it from the index: the key has to stay with the item when it moves.
   */
  keyExtractor: (item: T, index: number) => string;
  /**
   * The name of an item for assistive technology. A screen reader reads it
   * on the handle of the row, so use what the row shows as its title.
   */
  getItemLabel: (item: T) => string;
  /** Draws one row. Place the `dragHandle` it receives inside the row. */
  renderItem: (info: ReorderableListItem<T>) => ReactElement;
  /**
   * Called with the whole list in its new order when a drag ends in another
   * place, and when an item is moved one place from the keyboard or a screen
   * reader. Set it as `data` at once; save it afterwards, and set the earlier
   * order again if saving fails.
   */
  onReorder: (data: T[]) => void;
  /**
   * Removes the handles and stops reordering. The rows stay on screen and
   * the list still scrolls.
   */
  disabled?: boolean;
  /**
   * Anything outside `data` that the rows depend on, such as the id of the
   * selected row. The visible rows are drawn again when it changes.
   */
  extraData?: unknown;
  /**
   * Read by a screen reader after the name of a handle, to say how to move
   * the item. The default is an English sentence; pass a translation.
   */
  accessibilityHint?: string;
  /**
   * Identifies the list in tests. Each handle derives its own from it and the
   * key of its item: `reorderable-list-handle-42`.
   */
  testID?: string;
  /** Styles for each part: `container`, `content`, `item` and `handle`. */
  styles?: {
    /**
     * The view around the list. It fills its parent, so the parent needs a
     * bounded height.
     */
    container?: StyleProp<ViewStyle>;
    /** The scrolling content, for padding around all the rows. */
    content?: ViewStyle;
    /** The view the list wraps around each row. */
    item?: StyleProp<ViewStyle>;
    /** The touch area of a handle, 48 points wide and at least 48 tall. */
    handle?: StyleProp<ViewStyle>;
  };
  /**
   * Draws the inside of a handle in place of the six-dot icon. The touch
   * area around it, and what it reports to assistive technology, stay.
   */
  renderHandle?: (info: {item: T; index: number}) => ReactElement;
  /**
   * Called with `true` when a drag starts and `false` when it ends, for
   * example to hide a floating button during the drag. A move from the
   * keyboard or a screen reader does not call it.
   */
  onDragStateChange?: (dragging: boolean) => void;
  /** Called when the list is scrolled near its end. Load the next page here. */
  onEndReached?: () => void;
  /** Shown in place of the rows while `data` is empty. */
  ListEmptyComponent?: ReactElement;
}

/** Virtualized, handle-only reordering. Requires the host's GestureHandlerRootView. */
export function ReorderableList<T>(
  props: ReorderableListProps<T>,
): ReactElement {
  return (
    <View style={[layout.container, props.styles?.container]}>
      <DraxProvider>
        <ReorderableContent {...props} />
      </DraxProvider>
    </View>
  );
}

function ReorderableContent<T>({
  data,
  keyExtractor,
  getItemLabel,
  renderItem,
  onReorder,
  disabled = false,
  extraData,
  accessibilityHint = 'Hold and drag to reorder. Adjust up or down to move one place.',
  testID = 'reorderable-list',
  styles,
  renderHandle,
  onDragStateChange,
  onEndReached,
  ListEmptyComponent,
}: ReorderableListProps<T>): ReactElement {
  const {theme} = useTheme();
  const scrollRef = useRef<FlashListRef<T>>(null);
  const acceptedPositions = useMemo(
    () =>
      new Map(
        data.map((item, index) => [keyExtractor(item, index), index + 1]),
      ),
    [data, keyExtractor],
  );
  const sortable = useSortableList({
    data,
    keyExtractor,
    onReorder: (event) => {
      if (!disabled && event.fromIndex !== event.toIndex) onReorder(event.data);
    },
    lockToMainAxis: true,
    // Mouse dragging should begin immediately; touch keeps scroll protection.
    longPressDelay: Platform.OS === 'web' ? 0 : 220,
    animationConfig: 'spring',
    inactiveItemStyle: {opacity: 0.8},
    onDragStart: () => onDragStateChange?.(true),
    onDragEnd: () => onDragStateChange?.(false),
  });
  const moveAccessible = useCallback(
    (item: T, rowIndex: number, direction: -1 | 1): void => {
      if (disabled) return;
      const key = keyExtractor(item, rowIndex);
      const from = data.findIndex(
        (row, index) => keyExtractor(row, index) === key,
      );
      const to = from + direction;
      if (from < 0 || to < 0 || to >= data.length) return;
      const next = [...data];
      next.splice(from, 1);
      next.splice(to, 0, item);
      onReorder(next);
    },
    [data, disabled, keyExtractor, onReorder],
  );
  return (
    <SortableContainer
      sortable={sortable}
      scrollRef={scrollRef}
      style={layout.container}
    >
      <FlashList
        ref={scrollRef}
        data={sortable.data}
        extraData={extraData}
        // A committed reorder must not scroll to keep the former first item
        // anchored. The gesture engine already owns motion and autoscroll.
        maintainVisibleContentPosition={{disabled: true}}
        // Stable domain keys also keep recycled editors attached to their item.
        keyExtractor={keyExtractor}
        contentContainerStyle={styles?.content}
        onScroll={sortable.onScroll}
        onContentSizeChange={sortable.onContentSizeChange}
        onEndReached={onEndReached}
        ListEmptyComponent={ListEmptyComponent}
        scrollEventThrottle={16}
        // Without handles to focus, the list itself has to take the keyboard
        // on the web, or it cannot be scrolled without a pointer.
        {...(Platform.OS === 'web' && disabled ? {tabIndex: 0 as const} : null)}
        testID={testID}
        renderItem={({item, index}) => (
          <SortableItem
            sortable={sortable}
            index={index}
            draggable={!disabled}
            dragHandle
            style={styles?.item}
            accessible={false}
            accessibilityRole="none"
            accessibilityLabel={undefined}
            accessibilityHint={undefined}
          >
            {renderItem({
              item,
              index,
              dragHandle: disabled ? null : (
                <DraxHandle>
                  <View
                    accessible
                    focusable
                    {...(Platform.OS === 'web'
                      ? {
                          tabIndex: 0 as const,
                          // The DOM KeyboardEvent; typed loosely because React
                          // Native 0.88's ViewProps declares the native shape.
                          onKeyDown: (event: {
                            key?: string;
                            preventDefault: () => void;
                          }) => {
                            if (
                              event.key !== 'ArrowUp' &&
                              event.key !== 'ArrowDown'
                            )
                              return;
                            event.preventDefault();
                            moveAccessible(
                              item,
                              index,
                              event.key === 'ArrowUp' ? -1 : 1,
                            );
                          },
                        }
                      : {})}
                    accessibilityRole="adjustable"
                    accessibilityLabel={getItemLabel(item)}
                    accessibilityHint={accessibilityHint}
                    // The aria props, unlike accessibilityValue, also reach the
                    // web, where a slider needs aria-valuenow.
                    aria-valuemax={data.length}
                    aria-valuemin={1}
                    aria-valuenow={
                      acceptedPositions.get(keyExtractor(item, index)) ??
                      index + 1
                    }
                    accessibilityActions={[
                      {name: 'increment'},
                      {name: 'decrement'},
                    ]}
                    onAccessibilityAction={({nativeEvent}) => {
                      if (nativeEvent.actionName === 'increment')
                        moveAccessible(item, index, 1);
                      if (nativeEvent.actionName === 'decrement')
                        moveAccessible(item, index, -1);
                    }}
                    testID={`${testID}-handle-${keyExtractor(item, index)}`}
                    style={[layout.handle, styles?.handle]}
                  >
                    {renderHandle?.({item, index}) ?? (
                      <Icon
                        name="DotsSixVertical"
                        size={22}
                        color={theme.text.label}
                      />
                    )}
                  </View>
                </DraxHandle>
              ),
            })}
          </SortableItem>
        )}
      />
    </SortableContainer>
  );
}

const layout = StyleSheet.create({
  container: {flex: 1, minHeight: 0},
  handle: {
    width: 48,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
