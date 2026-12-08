import {useState} from 'react';
import {View} from 'react-native';

import {IconButton} from '../../uis/IconButton/IconButton';
import {Typography} from '../../uis/Typography/Typography';
import {Menu, type MenuItem} from './Menu';

export default function DocumentActions() {
  const [visible, setVisible] = useState(false);
  const [status, setStatus] = useState('Quarterly report');

  const items: MenuItem[] = [
    {text: 'Rename', onPress: () => setStatus('Renaming the report')},
    {text: 'Duplicate', onPress: () => setStatus('Report duplicated')},
    {
      text: 'Delete',
      destructive: true,
      onPress: () => setStatus('Report deleted'),
    },
  ];

  return (
    <View style={{alignItems: 'center', flexDirection: 'row', gap: 8}}>
      <Typography.Body2>{status}</Typography.Body2>
      <Menu
        accessibilityLabel="Report actions"
        items={items}
        onDismiss={() => setVisible(false)}
        visible={visible}
      >
        <IconButton
          accessibilityLabel="Report actions"
          icon="DotsThreeVertical"
          onPress={() => setVisible(true)}
          type="text"
        />
      </Menu>
    </View>
  );
}
