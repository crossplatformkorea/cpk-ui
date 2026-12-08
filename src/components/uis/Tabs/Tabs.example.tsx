import {useState} from 'react';
import {View} from 'react-native';

import {Typography} from '../Typography/Typography';
import {Tabs, type TabsItem} from './Tabs';

type Section = 'summary' | 'comments' | 'related';

const sections: TabsItem<Section>[] = [
  {value: 'summary', text: 'Summary'},
  {value: 'comments', text: 'Comments'},
  {value: 'related', text: 'Related'},
];

const content: Record<Section, string> = {
  summary: 'The article in three sentences.',
  comments: 'What readers said about the article.',
  related: 'More articles on the same subject.',
};

export default function ArticleSections() {
  const [section, setSection] = useState<Section>('summary');

  return (
    <View style={{gap: 16}}>
      <Tabs
        accessibilityLabel="Article sections"
        onValueChange={setSection}
        selectedValue={section}
        values={sections}
      />
      <Typography.Body2>{content[section]}</Typography.Body2>
    </View>
  );
}
