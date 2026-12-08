import React, {useState, type ReactElement} from 'react';
import {View} from 'react-native';
import {GestureHandlerRootView} from 'react-native-gesture-handler';
import {action} from 'storybook/actions';
import type {Meta, StoryObj} from '@storybook/react';
import {withThemeProvider} from '../../../../.storybook/decorators';
import {useCPK} from '../../../providers';
import {Typography} from '../Typography/Typography';
import {
  ReorderableList,
  type ReorderableListItem,
  type ReorderableListProps,
} from './ReorderableList';
import TaskList from './ReorderableList.example';

type Item = {id: string; name: string};

const keyExtractor = (item: Item): string => item.id;
const getItemLabel = (item: Item): string => item.name;
const items = (count: number): Item[] =>
  Array.from({length: count}, (_, index) => ({
    id: String(index),
    name:
      index === 1
        ? 'A very long item title that wraps onto two lines and ends with an ellipsis instead of displacing the handle'
        : `Item ${index + 1}`,
  }));

function Row({item, dragHandle}: ReorderableListItem<Item>): ReactElement {
  const {theme} = useCPK();

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        padding: 16,
        marginBottom: 8,
        borderWidth: 1,
        borderRadius: 20,
        borderColor: theme.role.border,
        backgroundColor: theme.bg.paper,
      }}
    >
      <Typography.Body2
        numberOfLines={2}
        ellipsizeMode="tail"
        style={{flex: 1, minWidth: 0}}
      >
        {item.name}
      </Typography.Body2>
      {dragHandle}
    </View>
  );
}

// The story keeps the order in state, as an application does. `data` seeds
// that state and `onReorder` updates it; the other props pass through.
function Example({
  data: initialData,
  onReorder,
  ...props
}: ReorderableListProps<Item>): ReactElement {
  const {theme} = useCPK();
  const [data, setData] = useState(initialData);
  return (
    <GestureHandlerRootView
      style={{
        height: 600,
        width: '100%',
        maxWidth: 720,
        padding: 20,
        backgroundColor: theme.bg.basic,
      }}
    >
      <ReorderableList
        {...props}
        data={data}
        onReorder={(next) => {
          setData(next);
          onReorder(next);
        }}
      />
    </GestureHandlerRootView>
  );
}
const meta = {
  title: 'Display/ReorderableList',
  component: ReorderableList,
  render: (args) => <Example {...args} />,
  args: {
    data: items(12),
    keyExtractor,
    getItemLabel,
    onReorder: action('onReorder'),
    renderItem: (info) => <Row {...info} />,
  },
  argTypes: {
    // The story owns the order; see Example.
    data: {control: false},
  },
  decorators: [withThemeProvider],
  parameters: {
    docs: {
      description: {
        component:
          "A scrolling list whose rows the user puts in a new order by dragging a handle. Choose it when the order is the user's to decide, such as tasks or favorites; a list that only displays rows does not need it. Only the rows near the viewport are mounted, rows may differ in height, and the list scrolls by itself while a row is dragged to an edge. Keep the order in state: set `data` from `onReorder`, then save it. Place the list inside a `GestureHandlerRootView` and a parent with a bounded height, and give each row a stable key. On touch screens a drag starts after the handle is held for a moment, so the list still scrolls.",
      },
      accessibility: [
        '- The row itself is not an accessibility element. What a screen reader finds in a row is what `renderItem` draws, plus the handle.',
        '- Each handle is an adjustable element named by `getItemLabel(item)`; the application has to supply that name. Its value is the position of the item, from 1 to the number of items.',
        '- With a screen reader, the increment action moves the item one place toward the end of the list and the decrement action one place toward the start. No visible "move up" or "move down" buttons are needed.',
        '- On the web each handle is in the tab order. With a handle focused, the Up and Down arrow keys move its item one place. A move past the first or the last place does nothing.',
        '- Every such move calls `onReorder` with the whole list in its new order, as a drag does.',
        '- The hint read after the name of a handle is in English by default. Pass `accessibilityHint` to translate it.',
        '- The touch area of a handle is 48 points wide and at least 48 points tall.',
        '- With `disabled`, the handles are not rendered. On the web the list then takes keyboard focus itself, so it can still be scrolled without a pointer.',
        '- When the device asks for reduced motion, the rows take their new places without animation.',
      ].join('\n'),
    },
  },
} satisfies Meta<ReorderableListProps<Item>>;
export default meta;
type Story = StoryObj<typeof meta>;

/**
 * A to-do list the user puts in order. The new order comes back in
 * `onReorder` and goes into state.
 */
export const Usage: Story = {
  render: () => (
    <GestureHandlerRootView style={{height: 280, width: '100%', maxWidth: 480}}>
      <TaskList />
    </GestureHandlerRootView>
  ),
};

/**
 * Twelve rows with a handle each. One title wraps onto two lines, to show
 * that rows of different heights reorder together.
 */
export const Default: Story = {};

/**
 * `disabled` removes the handles and keeps the rows, for a list the current
 * user may read but not reorder, or while an order is being saved.
 */
export const Disabled: Story = {args: {disabled: true}};

/**
 * 120 rows. Drag a row to the top or bottom edge and the list scrolls, so an
 * item can move beyond the rows that were on screen.
 */
export const LongList: Story = {args: {data: items(120)}};

/**
 * No rows. The list shows nothing by itself; pass `ListEmptyComponent` to
 * explain the empty state.
 */
export const Empty: Story = {args: {data: []}};
