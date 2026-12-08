import {useState} from 'react';
import {View} from 'react-native';

import {Typography} from '../Typography/Typography';
import {SegmentedControl, type SegmentedControlItem} from './SegmentedControl';

const periods: SegmentedControlItem[] = [
  {value: 'day', text: 'Day'},
  {value: 'week', text: 'Week'},
  {value: 'month', text: 'Month'},
];

export default function ActivityPeriod() {
  const [period, setPeriod] = useState<string | number>('week');

  return (
    <View style={{gap: 16}}>
      <SegmentedControl
        accessibilityLabel="Activity period"
        onValueChange={setPeriod}
        selectedValue={period}
        values={periods}
      />
      <Typography.Body2>Showing activity for this {period}.</Typography.Body2>
    </View>
  );
}
