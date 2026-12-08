import {useState} from 'react';
import {View} from 'react-native';
import Animated from 'react-native-reanimated';

import {Button} from '../Button/Button';
import {Typography} from '../Typography/Typography';
import {ParallaxHeader, useParallaxHeader} from './ParallaxHeader';

export default function ReadingList() {
  const {onScroll, scrollOffset} = useParallaxHeader();
  const [count, setCount] = useState(12);

  return (
    <View style={{flex: 1}}>
      <Animated.ScrollView
        contentContainerStyle={{paddingTop: 160}}
        onScroll={onScroll}
        scrollEventThrottle={16}
        // On the web, lets the keyboard reach the list to scroll it.
        tabIndex={0}
      >
        {Array.from({length: count}, (_, index) => (
          <Typography.Body2 key={index} style={{padding: 16}}>
            Article {index + 1}
          </Typography.Body2>
        ))}
      </Animated.ScrollView>
      <ParallaxHeader
        collapsedContent={
          <Typography.Heading5>Reading list</Typography.Heading5>
        }
        collapsedHeight={56}
        expandedContent={
          <Typography.Heading2>Reading list</Typography.Heading2>
        }
        expandedHeight={160}
        scrollOffset={scrollOffset}
        styles={{
          collapsedContent: {alignItems: 'center', justifyContent: 'center'},
          expandedContent: {justifyContent: 'flex-end', padding: 16},
          navigation: {alignItems: 'flex-end', justifyContent: 'center'},
        }}
      >
        <Button onPress={() => setCount(count + 1)} text="Add" type="text" />
      </ParallaxHeader>
    </View>
  );
}
