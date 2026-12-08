import {useState} from 'react';
import {View} from 'react-native';
import Animated, {
  runOnJS,
  useAnimatedScrollHandler,
  useSharedValue,
} from 'react-native-reanimated';

import {Typography} from '../Typography/Typography';
import {PageIndicator} from './PageIndicator';

const PAGE_WIDTH = 280;
const pages = ['Plan your week', 'Share with your team', 'Stay in sync'];

export default function OnboardingPager() {
  const progress = useSharedValue(0);
  const [currentIndex, setCurrentIndex] = useState(0);
  const onScroll = useAnimatedScrollHandler((event) => {
    const position = event.contentOffset.x / PAGE_WIDTH;

    progress.set(position);
    // The nearest page. The web sends no event when a scroll ends.
    runOnJS(setCurrentIndex)(Math.round(position));
  });

  return (
    <View style={{alignItems: 'center', gap: 16}}>
      <Animated.ScrollView
        horizontal
        onScroll={onScroll}
        pagingEnabled
        // The web reports a scroll while it moves only with a throttle set.
        scrollEventThrottle={16}
        showsHorizontalScrollIndicator={false}
        style={{width: PAGE_WIDTH}}
        // On the web, lets the keyboard reach the pages to scroll them.
        tabIndex={0}
      >
        {pages.map((title) => (
          <View key={title} style={{padding: 24, width: PAGE_WIDTH}}>
            <Typography.Heading5>{title}</Typography.Heading5>
          </View>
        ))}
      </Animated.ScrollView>
      <PageIndicator
        accessibilityLabel="Onboarding page"
        count={pages.length}
        currentIndex={currentIndex}
        progress={progress}
      />
    </View>
  );
}
