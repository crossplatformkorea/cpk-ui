import {useState} from 'react';
import {Pressable, View} from 'react-native';

import {Icon} from '../Icon/Icon';
import {Typography} from '../Typography/Typography';
import {SelectionFeedback} from './SelectionFeedback';

const plans = ['Monthly', 'Yearly', 'Lifetime'];

export default function PlanPicker() {
  const [selected, setSelected] = useState('Monthly');

  return (
    <View accessibilityRole="radiogroup">
      {plans.map((plan) => {
        const checked = plan === selected;

        return (
          <Pressable
            accessibilityLabel={plan}
            accessibilityRole="radio"
            accessibilityState={{checked}}
            aria-checked={checked}
            key={plan}
            onPress={() => setSelected(plan)}
            style={{alignItems: 'center', flexDirection: 'row', gap: 12}}
          >
            <SelectionFeedback
              active={checked}
              selection={selected}
              style={{padding: 10}}
              variant="pop"
            >
              <Icon name={checked ? 'CheckCircleFill' : 'Circle'} size={24} />
            </SelectionFeedback>
            <Typography.Body2>{plan}</Typography.Body2>
          </Pressable>
        );
      })}
    </View>
  );
}
