import React, {type ReactElement} from 'react';
import {StyleSheet, View} from 'react-native';
import Animated from 'react-native-reanimated';
import type {SharedValue} from 'react-native-reanimated';
import type {Meta, StoryObj} from '@storybook/react';

import {withThemeProvider} from '../../../../.storybook/decorators';
import {StoryText} from '../../../../.storybook/story-ui';
import {useTheme} from '../../../providers/ThemeProvider';
import {
  ParallaxHeader,
  useParallaxHeader,
  type ParallaxHeaderProps,
} from './ParallaxHeader';
import ReadingList from './ParallaxHeader.example';

const STORY_OFFSET: SharedValue<number> = {
  value: 0,
  get: () => 0,
  set: () => undefined,
  addListener: () => undefined,
  removeListener: () => undefined,
  modify: () => undefined,
};

function ParallaxExample({
  backgroundColor,
  collapsedHeight,
  expandedHeight,
  style,
  styles: partStyles,
  testID,
}: Omit<ParallaxHeaderProps, 'scrollOffset'>): ReactElement {
  const {theme} = useTheme();
  const {onScroll, scrollOffset} = useParallaxHeader();
  // The header sits on the primary color, so its text takes the matching
  // foreground instead of the page text color.
  const headerBg = backgroundColor ?? theme.button.primary.bg;
  const headerText = theme.button.primary.text;
  return (
    <View style={[styles.frame, {backgroundColor: theme.bg.paper}]}>
      <Animated.ScrollView
        // Focusable, so the rows can be scrolled from the keyboard on the web.
        tabIndex={0}
        contentContainerStyle={{paddingTop: expandedHeight, paddingBottom: 32}}
        onScroll={onScroll}
        scrollEventThrottle={16}
      >
        {Array.from({length: 16}, (_, index) => (
          <View
            key={index}
            style={[styles.row, {borderColor: theme.bg.disabled}]}
          >
            <StoryText>Scrollable row {index + 1}</StoryText>
          </View>
        ))}
      </Animated.ScrollView>
      <ParallaxHeader
        backgroundColor={headerBg}
        collapsedContent={
          <View style={styles.compactTitle}>
            <StoryText color={headerText}>Team projects</StoryText>
          </View>
        }
        collapsedHeight={collapsedHeight}
        expandedContent={
          <View style={styles.largeTitle}>
            <StoryText color={headerText}>Team projects</StoryText>
            <StoryText color={headerText}>August activity</StoryText>
          </View>
        }
        expandedHeight={expandedHeight}
        scrollOffset={scrollOffset}
        style={style}
        styles={partStyles}
        testID={testID}
      >
        <View style={styles.navigation}>
          <StoryText color={headerText}>Menu</StoryText>
          <StoryText color={headerText}>Add</StoryText>
        </View>
      </ParallaxHeader>
    </View>
  );
}

const meta = {
  title: 'Display/ParallaxHeader',
  component: ParallaxHeader,
  args: {
    collapsedHeight: 56,
    expandedHeight: 176,
    scrollOffset: STORY_OFFSET,
  },
  decorators: [withThemeProvider],
  parameters: {
    docs: {
      description: {
        component:
          'A tall header that shrinks to a bar as the list under it scrolls. Use it on a screen whose title deserves room at the top, such as a profile or a collection; a screen with a plain bar does not need it. The header lies over the list instead of inside it: `useParallaxHeader()` gives the scroll handler for an animated ScrollView, FlatList or FlashList and the offset for the header, and the list content takes `expandedHeight` as its top padding. The collapse runs on the UI thread, without a React render per scroll event, on native and on the web. It has three layers: `expandedContent` fades out, `collapsedContent` fades in, and `children` stay at the top and are the only part that can be pressed.',
      },
      accessibility: [
        '- The header sets no role, name or heading level on any of its parts. A screen reader finds what you render in `children`, `expandedContent` and `collapsedContent`, so mark your title as a heading yourself.',
        '- `expandedContent` and `collapsedContent` are both mounted the whole time and are faded with opacity. Only one of them is exposed to assistive technology at a time: the expanded content until the collapse is 70% done, where neither is visible, and the collapsed content from there. A title in both is read once.',
        '- `expandedContent` and `collapsedContent` take no touches. Put every control that must be pressed or focused in `children`, which stay at the top at every scroll position.',
        '- The row for `children` is as tall as `collapsedHeight`; keep it at 44 points or more when it holds buttons.',
        '- When the device asks for reduced motion, the two contents do not cross-fade and the expanded content does not drift: they swap at the moment the header is fully collapsed, on screen and for assistive technology alike. The header still follows the scroll position.',
        '- The header does not scroll the list or move focus.',
      ].join('\n'),
    },
  },
} satisfies Meta<typeof ParallaxHeader>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * A reading list under a header that shrinks from 160 to 56 points. The Add
 * button is in `children`, so it can be pressed at every scroll position.
 */
export const Usage: Story = {
  render: () => (
    <View style={{height: 480, width: '100%', maxWidth: 480}}>
      <ReadingList />
    </View>
  ),
};

/**
 * The header over a list of rows, drawn from the controls. Change
 * `expandedHeight`, `collapsedHeight` and `backgroundColor`, then scroll the
 * rows. The story supplies the contents and the scroll offset itself.
 */
export const Playground: Story = {
  argTypes: {
    // The story takes the offset from its own list; see ParallaxExample.
    scrollOffset: {control: false},
    children: {control: false},
    collapsedContent: {control: false},
    expandedContent: {control: false},
  },
  render: (args) => <ParallaxExample {...args} />,
};

/**
 * A 176-point header that collapses to a 56-point bar, on the primary
 * color. Scroll the rows to see the large title give way to the small one.
 */
export const Standard: Story = {
  render: () => <ParallaxExample collapsedHeight={56} expandedHeight={176} />,
};

/**
 * A shorter range, from 132 to 52 points, for a screen where the list
 * should start higher. The collapse finishes after 80 points of scrolling.
 */
export const CompactRange: Story = {
  render: () => <ParallaxExample collapsedHeight={52} expandedHeight={132} />,
};

const styles = StyleSheet.create({
  compactTitle: {alignItems: 'center', justifyContent: 'center', flex: 1},
  frame: {height: 560, overflow: 'hidden', position: 'relative', width: '100%'},
  largeTitle: {gap: 8, justifyContent: 'flex-end', padding: 20},
  navigation: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  row: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    minHeight: 64,
    padding: 16,
  },
});
