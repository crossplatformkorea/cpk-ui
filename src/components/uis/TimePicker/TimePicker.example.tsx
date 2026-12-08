import {useState} from 'react';
import {View} from 'react-native';

import {Typography} from '../Typography/Typography';
import {TimePicker} from './TimePicker';

export default function ReminderTime() {
  // Only the hours and the minutes are edited; the day stays as it is.
  const [time, setTime] = useState(() => new Date(2026, 2, 9, 8, 30));

  return (
    <View style={{gap: 12}}>
      <Typography.Body2>Remind me at</Typography.Body2>
      <TimePicker locale="en-US" onChange={setTime} value={time} />
    </View>
  );
}
