import {View} from 'react-native';

import {Typography} from './Typography';

export default function ArticleIntro() {
  return (
    <View style={{gap: 8}}>
      <Typography.Heading3 accessibilityRole="header">
        A herb garden on the windowsill
      </Typography.Heading3>
      <Typography.Body3>4 min read</Typography.Body3>
      <Typography.Body1>
        Basil, mint and thyme grow well in a sunny window. Water them when the
        top of the soil feels dry.
      </Typography.Body1>
    </View>
  );
}
