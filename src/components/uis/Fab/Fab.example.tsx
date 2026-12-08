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
        // Each action says what it does, for people who cannot see the icon.
        icons={[
          {icon: 'PencilSimple', accessibilityLabel: 'Write a note'},
          {icon: 'Camera', accessibilityLabel: 'Take a photo'},
          {icon: 'Microphone', accessibilityLabel: 'Record a voice memo'},
        ]}
        isActive={open}
        labels={{open: 'New note', close: 'Close'}}
        onPressFab={() => setOpen((value) => !value)}
        onPressItem={(icon) => {
          setLastAction(icon);
          setOpen(false);
        }}
      />
    </View>
  );
}
