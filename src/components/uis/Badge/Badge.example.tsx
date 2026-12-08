import {useState} from 'react';
import {View} from 'react-native';

import {Button} from '../Button/Button';
import {Icon} from '../Icon/Icon';
import {Badge} from './Badge';

export default function InboxStatus() {
  const [unread, setUnread] = useState(3);

  return (
    <View style={{alignItems: 'center', flexDirection: 'row', gap: 24}}>
      <Badge accessibilityLabel={`Unread messages: ${unread}`} text={unread}>
        <Icon name="Envelope" size={28} />
      </Badge>
      <Button
        onPress={() => setUnread((count) => count + 1)}
        text="Receive one"
        type="outlined"
      />
      <Button onPress={() => setUnread(0)} text="Mark all read" type="text" />
    </View>
  );
}
