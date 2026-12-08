import {useState} from 'react';
import {View} from 'react-native';

import {useCPK} from '../../../providers';
import {Button} from '../../uis/Button/Button';
import {SwitchToggle} from '../../uis/SwitchToggle/SwitchToggle';
import {Typography} from '../../uis/Typography/Typography';

export default function NotificationSettings() {
  const {snackbar} = useCPK();
  const [weeklySummary, setWeeklySummary] = useState(true);

  const save = () => {
    snackbar.open({
      color: 'success',
      text: 'Settings saved',
      timer: 3000,
    });
  };

  return (
    <View style={{alignItems: 'flex-start', gap: 16}}>
      <View style={{alignItems: 'center', flexDirection: 'row', gap: 12}}>
        <SwitchToggle
          accessibilityLabel="Weekly summary"
          isOn={weeklySummary}
          onPress={() => setWeeklySummary(!weeklySummary)}
        />
        <Typography.Body2>Weekly summary</Typography.Body2>
      </View>
      <Button onPress={save} text="Save settings" />
    </View>
  );
}
