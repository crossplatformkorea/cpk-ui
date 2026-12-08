import {useState} from 'react';
import {View} from 'react-native';

import {Button} from '../../uis/Button/Button';
import {Typography} from '../../uis/Typography/Typography';
import {BottomSheet} from './BottomSheet';

export default function ShareFileSheet() {
  const [visible, setVisible] = useState(false);
  const [result, setResult] = useState('Not shared yet');

  const choose = (value: string) => {
    setResult(value);
    setVisible(false);
  };

  return (
    <View style={{alignItems: 'flex-start', gap: 12}}>
      <Button onPress={() => setVisible(true)} text="Share file" />
      <Typography.Body2>{result}</Typography.Body2>
      <BottomSheet
        accessibilityLabel="Share options"
        onDismiss={() => setVisible(false)}
        visible={visible}
      >
        <View style={{gap: 12}}>
          <Typography.Heading5>Share this file</Typography.Heading5>
          <Button onPress={() => choose('Link copied')} text="Copy link" />
          <Button
            color="light"
            onPress={() => choose('Sent by email')}
            text="Send by email"
          />
        </View>
      </BottomSheet>
    </View>
  );
}
