import {useState} from 'react';

import {Icon} from '../Icon/Icon';
import {Typography} from '../Typography/Typography';
import {CustomPressable} from './CustomPressable';

export default function MuteNotificationsRow() {
  const [muted, setMuted] = useState(false);

  return (
    <CustomPressable
      onPress={() => setMuted((value) => !value)}
      style={{
        alignItems: 'center',
        borderRadius: 8,
        flexDirection: 'row',
        gap: 12,
        padding: 12,
      }}
    >
      <Icon name={muted ? 'BellSlash' : 'Bell'} />
      <Typography.Body2>
        {muted ? 'Notifications are muted' : 'Notifications are on'}
      </Typography.Body2>
    </CustomPressable>
  );
}
