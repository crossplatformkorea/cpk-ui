import React, {useEffect, useRef, useState} from 'react';
import {
  Platform,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import Animated, {
  useAnimatedScrollHandler,
  useSharedValue,
} from 'react-native-reanimated';
import type {Meta, StoryObj} from '@storybook/react';

import {withThemeProvider} from '../../../../.storybook/decorators';
import {Typography} from '../Typography/Typography';
import {PageIndicator} from './PageIndicator';
import OnboardingPager from './PageIndicator.example';

const meta = {
  title: 'Feedback/PageIndicator',
  component: PageIndicator,
  decorators: [withThemeProvider],
  parameters: {
    docs: {
      description: {
        component:
          'Dots that show which page of a horizontal pager is on screen, with a pill that slides between them as the pager moves. Pass the pager position as a Reanimated shared value in `progress`, updated from a scroll worklet, so the pill follows the finger and turns back when a swipe is reversed; an index that changes only after the scroll ends would make it jump. Pass the settled page in `currentIndex`. The dots are not buttons. Use it for a few pages the user swipes through, such as onboarding or an image carousel; for sections the user picks by name, use Tabs or SegmentedControl.',
      },
      accessibility: [
        '- The indicator is one element for assistive technology, with the `progressbar` role, named by `accessibilityLabel`. There is no fallback, so pass one.',
        '- It reports the page as its value: a whole number from 1 to `count`, the page nearest to `currentIndex`. A screen reader reads the text from `formatAccessibilityValue`, "2 / 5" by default, not a percentage. Pass a function that returns a translated sentence, such as "Page 2 of 5".',
        '- Update `currentIndex` as the pager moves from page to page. On the web no event says that a scroll has ended, so derive it from the scroll position.',
        '- It takes no touches: the dots cannot be pressed, and a touch on them reaches what is behind. The pager is what changes the page.',
        '- When the system asks for reduced motion, or with `reducedMotion`, the pill moves to `currentIndex` in one step and does not follow the swipe.',
      ].join('\n'),
    },
  },
} satisfies Meta<typeof PageIndicator>;
export default meta;
type Story = StoryObj<typeof Pager>;

interface WebScrollNode {
  scrollLeft: number;
  addEventListener: (type: string, listener: () => void) => void;
  removeEventListener: (type: string, listener: () => void) => void;
}

function isWebScrollNode(node: unknown): node is WebScrollNode {
  return (
    typeof node === 'object' &&
    node !== null &&
    'scrollLeft' in node &&
    typeof node.scrollLeft === 'number' &&
    'addEventListener' in node &&
    typeof node.addEventListener === 'function' &&
    'removeEventListener' in node &&
    typeof node.removeEventListener === 'function'
  );
}

function Pager({reducedMotion = false}: {reducedMotion?: boolean}) {
  const progress = useSharedValue(0);
  const [currentIndex, setCurrentIndex] = useState(0);
  const scrollRef =
    useRef<React.ComponentRef<typeof Animated.ScrollView>>(null);
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const node: unknown = scrollRef.current?.getScrollableNode();
    if (!isWebScrollNode(node)) return;
    // Unlike inactivity, scrollend waits for both scrolling and the user's
    // gesture to finish. A paused finger must not commit a new page.
    const onScrollEnd = (): void => {
      setCurrentIndex(
        Math.max(0, Math.min(2, Math.round(node.scrollLeft / 280))),
      );
    };
    node.addEventListener('scrollend', onScrollEnd);
    return () => node.removeEventListener('scrollend', onScrollEnd);
  }, []);
  const onScroll = useAnimatedScrollHandler((event) => {
    progress.set(event.contentOffset.x / 280);
  });
  // React state is owned by scrollend; only continuous progress changes here.
  const onWebScroll = (
    event: NativeSyntheticEvent<NativeScrollEvent>,
  ): void => {
    const position = event.nativeEvent.contentOffset.x / 280;
    progress.set(position);
  };
  return (
    <View style={{gap: 24, padding: 24}}>
      <Animated.ScrollView
        ref={scrollRef}
        // Focusable, so the pages can be scrolled from the keyboard on the web.
        tabIndex={0}
        horizontal
        pagingEnabled
        onScroll={Platform.OS === 'web' ? onWebScroll : onScroll}
        scrollEventThrottle={16}
        showsHorizontalScrollIndicator={false}
        style={{width: 280, height: 120}}
        onMomentumScrollEnd={(event) =>
          setCurrentIndex(Math.round(event.nativeEvent.contentOffset.x / 280))
        }
      >
        {['First page', 'Second page', 'Last page'].map((label) => (
          <View
            key={label}
            style={{width: 280, justifyContent: 'center', alignItems: 'center'}}
          >
            <Typography.Heading4>{label}</Typography.Heading4>
          </View>
        ))}
      </Animated.ScrollView>
      <PageIndicator
        accessibilityLabel="Onboarding page"
        count={3}
        currentIndex={currentIndex}
        progress={progress}
        reducedMotion={reducedMotion}
      />
    </View>
  );
}

/**
 * Update `progress` in the pager's scroll worklet, and set `currentIndex` to
 * the nearest page from the same worklet. That also works on the web, which
 * sends no event when a scroll ends.
 */
export const Usage: Story = {render: () => <OnboardingPager />};

/**
 * Swipe the pages, and reverse a swipe halfway: the pill follows the position
 * of the pager, not the page it will land on.
 */
export const Continuous: Story = {render: () => <Pager />};

/**
 * With `reducedMotion` the pill waits for the pager to settle and then moves
 * to the new page in one step. The system setting does the same by default.
 */
export const ReducedMotion: Story = {render: () => <Pager reducedMotion />};
