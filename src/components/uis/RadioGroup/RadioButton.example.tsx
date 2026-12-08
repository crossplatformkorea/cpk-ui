import {useState} from 'react';
import {View} from 'react-native';

import {Typography} from '../Typography/Typography';
import {RadioButton} from './RadioButton';

const plans = [
  {value: 'monthly', label: 'Monthly', detail: 'Billed every month'},
  {value: 'yearly', label: 'Yearly', detail: 'Billed once, two months free'},
];

export default function PlanOptions() {
  const [plan, setPlan] = useState('monthly');

  return (
    <View
      accessibilityLabel="Plan"
      accessibilityRole="radiogroup"
      style={{gap: 12}}
    >
      {plans.map((item) => (
        <View key={item.value}>
          <RadioButton
            label={item.label}
            onPress={() => setPlan(item.value)}
            selected={plan === item.value}
          />
          <Typography.Body3>{item.detail}</Typography.Body3>
        </View>
      ))}
    </View>
  );
}
