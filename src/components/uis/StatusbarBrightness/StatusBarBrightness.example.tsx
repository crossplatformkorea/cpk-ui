import {View} from 'react-native';

import {Typography} from '../Typography/Typography';
import {StatusBarBrightness} from './StatusBarBrightness';

export default function HomeScreen() {
  return (
    <View style={{flex: 1, padding: 16, gap: 8}}>
      <StatusBarBrightness />
      <Typography.Heading3>Home</Typography.Heading3>
      <Typography.Body2>
        The clock and the battery icon stay readable when the theme changes.
      </Typography.Body2>
    </View>
  );
}
