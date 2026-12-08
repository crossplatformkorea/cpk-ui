import {useEffect, useState} from 'react';
import {View} from 'react-native';

import {Button} from '../Button/Button';
import {Typography} from '../Typography/Typography';
import {ProgressBar} from './ProgressBar';

export default function FileUpload() {
  const [value, setValue] = useState(0);
  const uploading = value > 0 && value < 1;

  // Stands in for the progress events of a real upload.
  useEffect(() => {
    if (!uploading) return undefined;

    const timer = setTimeout(() => {
      setValue((current) => Math.min(1, current + 0.1));
    }, 300);

    return () => clearTimeout(timer);
  }, [uploading, value]);

  return (
    <View style={{gap: 12}}>
      <Typography.Body2>
        {value === 1 ? 'report.pdf uploaded' : 'report.pdf'}
      </Typography.Body2>
      <ProgressBar accessibilityLabel="Uploading report.pdf" value={value} />
      <Button
        disabled={uploading}
        onPress={() => setValue(0.1)}
        style={{alignSelf: 'flex-start'}}
        text={value === 1 ? 'Upload again' : 'Upload file'}
      />
    </View>
  );
}
