import {useState} from 'react';
import {View} from 'react-native';

import {Typography} from '../Typography/Typography';
import {Slider} from './Slider';

export default function VolumeSetting() {
  const [volume, setVolume] = useState(40);

  return (
    <View>
      <Typography.Body2>Volume: {volume}%</Typography.Body2>
      <Slider
        accessibilityLabel="Volume"
        formatValue={(value) => `${value} percent`}
        maximumValue={100}
        onValueChange={setVolume}
        step={1}
        value={volume}
      />
    </View>
  );
}
