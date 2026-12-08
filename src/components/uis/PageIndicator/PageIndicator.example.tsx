import {useState} from 'react';
import {View} from 'react-native';
import Animated, {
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
    progress.set(event.contentOffset.x / PAGE_WIDTH);
  });

  return (
    <View style={{alignItems: 'center', gap: 16}}>
      <Animated.ScrollView
        horizontal
        onMomentumScrollEnd={(event) =>
          setCurrentIndex(
            Math.round(event.nativeEvent.contentOffset.x / PAGE_WIDTH),
          )
        }
        onScroll={onScroll}
        pagingEnabled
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
