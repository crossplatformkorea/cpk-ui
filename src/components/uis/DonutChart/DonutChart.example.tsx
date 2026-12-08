import {View} from 'react-native';

import {Typography} from '../Typography/Typography';
import {DonutChart, type DonutChartDatum} from './DonutChart';

const storage = [
  {key: 'photos', label: 'Photos', value: 48, color: '#4C6EF5'},
  {key: 'videos', label: 'Videos', value: 27, color: '#20C997'},
  {key: 'documents', label: 'Documents', value: 15, color: '#F7C948'},
  {key: 'other', label: 'Other', value: 10, color: '#ADB5BD'},
] satisfies DonutChartDatum[];

const summary = storage
  .map(({label, value}) => `${label} ${value} GB`)
  .join(', ');

export default function StorageUse() {
  return (
    <View style={{alignItems: 'center', gap: 16}}>
      <DonutChart
        accessibilityLabel={`Storage used, 100 GB: ${summary}`}
        data={storage}
      >
        <Typography.Heading3>100 GB</Typography.Heading3>
      </DonutChart>
      <View style={{gap: 4}}>
        {storage.map(({key, label, value, color}) => (
          <View
            key={key}
            style={{flexDirection: 'row', alignItems: 'center', gap: 8}}
          >
            <View style={{width: 10, height: 10, backgroundColor: color}} />
            <Typography.Body3>
              {label}: {value} GB
            </Typography.Body3>
          </View>
        ))}
      </View>
    </View>
  );
}
