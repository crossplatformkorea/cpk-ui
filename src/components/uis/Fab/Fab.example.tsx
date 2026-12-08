import {useState} from 'react';
import {View} from 'react-native';

import {type IconName} from '../Icon/Icon';
import {Typography} from '../Typography/Typography';
import {Fab} from './Fab';

export default function NewNoteActions() {
  const [open, setOpen] = useState(false);
  const [lastAction, setLastAction] = useState<IconName>();

  return (
    <View style={{flex: 1}}>
      <Typography.Body2>
        {lastAction ? `Last action: ${lastAction}` : 'No note started yet.'}
      </Typography.Body2>
      <Fab
        icons={['PencilSimple', 'Camera', 'Microphone']}
        isActive={open}
        onPressFab={() => setOpen((value) => !value)}
        onPressItem={(icon) => {
          setLastAction(icon);
          setOpen(false);
        }}
      />
    </View>
  );
}
