import {View} from 'react-native';

import {Typography} from '../Typography/Typography';
import {Accordion} from './Accordion';

const questions = [
  {
    title: 'How do I reset my password?',
    items: ['Open Settings, choose Account, then choose Reset password.'],
  },
  {
    title: 'Can I use the app offline?',
    items: [
      'Yes. Changes are saved on the device.',
      'They are sent the next time the device is online.',
    ],
  },
  {
    title: 'How do I delete my account?',
    items: ['Write to support from the address you signed up with.'],
  },
];

export default function FrequentlyAskedQuestions() {
  return (
    <View style={{gap: 12}}>
      <Typography.Heading3>Frequently asked questions</Typography.Heading3>
      <Accordion data={questions} defaultExpandedIndexes={[0]} />
    </View>
  );
}
