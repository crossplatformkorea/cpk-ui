import {View} from 'react-native';

import {Typography} from '../Typography/Typography';
import {Hr} from './Hr';

export default function AccountSections() {
  return (
    <View style={{gap: 12}}>
      <Typography.Body2>Profile</Typography.Body2>
      <Hr />
      <Typography.Body2>Notifications</Typography.Body2>
      <Hr />
      <Typography.Body2>Privacy</Typography.Body2>
    </View>
  );
}
