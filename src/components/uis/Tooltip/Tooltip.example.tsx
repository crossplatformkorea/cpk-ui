import {useState} from 'react';
import {View} from 'react-native';

import {IconButton} from '../IconButton/IconButton';
import {Typography} from '../Typography/Typography';
import {Tooltip} from './Tooltip';

export default function DocumentToolbar() {
  const [status, setStatus] = useState('Hover, focus or long-press a button');

  return (
    <View style={{gap: 12}}>
      <View style={{flexDirection: 'row', gap: 8}}>
        <Tooltip text="Copy link">
          <IconButton
            accessibilityLabel="Copy link"
            icon="Link"
            onPress={() => setStatus('Link copied')}
            type="outlined"
          />
        </Tooltip>
        <Tooltip placement="bottom" text="Move to trash">
          <IconButton
            accessibilityLabel="Move to trash"
            icon="Trash"
            onPress={() => setStatus('Moved to trash')}
            type="outlined"
          />
        </Tooltip>
      </View>
      <Typography.Body3>{status}</Typography.Body3>
    </View>
  );
}
