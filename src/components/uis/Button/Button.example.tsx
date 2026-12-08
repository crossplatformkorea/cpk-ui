import {useState} from 'react';
import {View} from 'react-native';

import {Typography} from '../Typography/Typography';
import {Button} from './Button';

// Stands in for the request that saves the form.
const saveProfile = (): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, 1200));

export default function ProfileFormActions() {
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState('You have unsaved changes.');

  const save = async (): Promise<void> => {
    setSaving(true);
    await saveProfile();
    setSaving(false);
    setStatus('Saved.');
  };

  return (
    <View style={{gap: 12}}>
      <Typography.Body3>{status}</Typography.Body3>
      <View style={{flexDirection: 'row', gap: 12}}>
        <Button
          disabled={saving}
          onPress={() => setStatus('Changes discarded.')}
          text="Discard"
          type="outlined"
        />
        <Button loading={saving} onPress={save} text="Save changes" />
      </View>
    </View>
  );
}
