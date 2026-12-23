import {useState} from 'react';
import {View} from 'react-native';
import type {Meta, StoryObj} from '@storybook/react';
import {Accordion} from './Accordion';
import FrequentlyAskedQuestions from './Accordion.example';
import {Button} from '../Button/Button';
import {withThemeProvider} from '../../../../.storybook/decorators';
import {StoryText} from '../../../../.storybook/story-ui';

const ACCORDION_DOCS =
  'A stack of titled sections that open and close one by one, so a long page shows its outline first. Any number of sections can be open at once. Use it for content the reader needs only part of, such as frequently asked questions or grouped settings; for views the user switches between, where exactly one is on screen, use Tabs instead. Sections start closed: open some with `defaultExpandedIndexes`, or own the state with `expandedIndexes` and `onExpandedChange`. Avoid opening every section when the content is long.';

const ACCORDION_ACCESSIBILITY = [
  '- Each title row is a button. Its name is the section `title` when that is a string. A title of any other type is named by `labels.section`, "Accordion section" by default, so pass a name that fits or give such a section its own header with `renderHeader`.',
  '- The title row reports whether its section is expanded or collapsed. Its hint is `labels.expandHint` while closed and `labels.collapseHint` while open: "Double tap to expand" and "Double tap to collapse" by default. The defaults are English; pass translations in `labels`.',
  '- On the web the title rows are in the tab order, and Enter or Space opens and closes the focused section.',
  '- The body of a closed section is not rendered and is hidden from assistive technology.',
  '- A header drawn by `renderHeader` gets none of this. Give your control the button role, a name and the expanded state, and call `toggle` from it.',
  '- With `onPressItem` each row is a button named by its content, and on the web a tab stop that Enter or Space presses.',
  '- The title row is at least 40 points tall at `small`, 48 at `medium` and 56 at `large`.',
  '- Opening and closing are not animated when the device asks for reduced motion.',
].join('\n');

const meta = {
  title: 'Display/Accordion',
  component: Accordion,
  parameters: {
    docs: {
      description: {
        component: ACCORDION_DOCS,
      },
      accessibility: ACCORDION_ACCESSIBILITY,
    },
  },
  argTypes: {
    size: {
      control: 'radio',
      options: ['small', 'medium', 'large', 16, 20, 24],
      description:
        'Accordion size: "small" (40px title), "medium" (48px title), "large" (56px title), or custom number',
    },
  },
  decorators: [withThemeProvider],
} satisfies Meta<typeof Accordion>;

export default meta;

type Story = StoryObj<typeof meta>;

const defaultData = [
  {
    title: 'Installation',
    items: ['Package manager', 'Peer dependencies', 'Provider setup'],
  },
  {
    title: 'Theming',
    items: ['Color roles', 'Light and dark modes', 'Custom tokens'],
  },
  {
    title: 'Platform behavior',
    items: ['iOS', 'Android', 'Web'],
  },
];

/**
 * Questions and their answers. The first section starts open so the reader
 * sees what a section holds.
 */
export const Usage: Story = {
  args: {data: defaultData},
  render: () => (
    <View style={{maxWidth: 480}}>
      <FrequentlyAskedQuestions />
    </View>
  ),
};

/**
 * Every section starts closed, the default. Use it when the titles alone let
 * the reader find the section they need.
 */
export const Basic: Story = {
  args: {
    size: 'medium',
    animDuration: 200,
    collapseOnStart: true,
    onPressItem: () => {},
    data: defaultData,
    shouldAnimate: true,
  },
};

/**
 * `defaultExpandedIndexes={[0]}` opens the first section at the start, for a
 * page where one section answers most visits.
 */
export const FirstItemExpanded: Story = {
  args: {
    size: 'medium',
    animDuration: 200,
    defaultExpandedIndexes: [0],
    onPressItem: () => {},
    data: defaultData,
    shouldAnimate: true,
  },
};

/**
 * Several sections start open. Opening one section never closes another, so
 * the reader can compare them.
 */
export const MultipleItemsExpanded: Story = {
  args: {
    size: 'medium',
    animDuration: 200,
    defaultExpandedIndexes: [0, 2],
    onPressItem: () => {},
    data: defaultData,
    shouldAnimate: true,
  },
};

/**
 * `expandAllOnStart` opens every section at the start. It suits short
 * content that the reader may want to fold away.
 */
export const AllItemsExpanded: Story = {
  args: {
    size: 'medium',
    animDuration: 200,
    expandAllOnStart: true,
    onPressItem: () => {},
    data: defaultData,
    shouldAnimate: true,
  },
};

function ControlledActionsExample() {
  const [expanded, setExpanded] = useState(false);
  return (
    <Accordion
      data={[{title: 'Meal', items: ['Actions']}]}
      expandedIndexes={expanded ? [0] : []}
      onExpandedChange={(_, open) => setExpanded(open)}
      renderHeader={({title, toggle}) => (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: 16,
          }}
        >
          <StoryText>{title}</StoryText>
          <Button text="More" type="text" onPress={toggle} />
        </View>
      )}
      renderItem={() => (
        <View style={{flexDirection: 'row', gap: 8}}>
          <Button text="Edit" type="text" />
          <Button text="Archive" type="text" color="danger" />
        </View>
      )}
      styles={{
        container: {borderRadius: 16, borderWidth: 1, borderColor: '#dfe3ec'},
      }}
    />
  );
}

/**
 * The open sections live in your state through `expandedIndexes`, and
 * `renderHeader` draws the header, so a button other than the title row
 * opens the section.
 */
export const ControlledActions: Story = {
  args: {data: defaultData},
  render: () => <ControlledActionsExample />,
};
