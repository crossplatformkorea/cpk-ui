import {useState} from 'react';
import {View} from 'react-native';

import {Checkbox} from './Checkbox';

const topics = ['Product updates', 'Weekly digest', 'Security alerts'];

export default function EmailPreferences() {
  const [subscribed, setSubscribed] = useState(['Security alerts']);

  const toggle = (topic: string): void => {
    setSubscribed((current) =>
      current.includes(topic)
        ? current.filter((item) => item !== topic)
        : [...current, topic],
    );
  };

  return (
    <View>
      {topics.map((topic) => (
        <Checkbox
          checked={subscribed.includes(topic)}
          key={topic}
          onPress={() => toggle(topic)}
          text={topic}
        />
      ))}
    </View>
  );
}
