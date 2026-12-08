import {useState} from 'react';
import {View} from 'react-native';

import {useCPK} from '../../../providers';
import {SwitchToggle} from '../../uis/SwitchToggle/SwitchToggle';
import {Typography} from '../../uis/Typography/Typography';

export default function NotificationSettings() {
  const {snackbar} = useCPK();
  const [weeklySummary, setWeeklySummary] = useState(true);

  const toggle = () => {
    const next = !weeklySummary;

    setWeeklySummary(next);
    snackbar.open({
      text: next ? 'Weekly summary turned on' : 'Weekly summary turned off',
      actionText: 'Undo',
      onActionPress: () => setWeeklySummary(!next),
      timer: 5000,
    });
  };

  return (
    <View style={{alignItems: 'center', flexDirection: 'row', gap: 12}}>
      <SwitchToggle
        accessibilityLabel="Weekly summary"
        isOn={weeklySummary}
        onPress={toggle}
      />
      <Typography.Body2>Weekly summary</Typography.Body2>
    </View>
  );
}
