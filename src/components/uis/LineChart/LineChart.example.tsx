import {useState} from 'react';

import {LineChart, type LineChartDatum} from './LineChart';

const visits: LineChartDatum[] = [
  {key: 'mon', label: 'Mon', value: 320},
  {key: 'tue', label: 'Tue', value: 410},
  {key: 'wed', label: 'Wed', value: 380},
  {key: 'thu', label: 'Thu', value: 520},
  {key: 'fri', label: 'Fri', value: 610},
  {key: 'sat', label: 'Sat', value: 290},
  {key: 'sun', label: 'Sun', value: 240},
];

export default function WeeklyVisits() {
  const [selectedKey, setSelectedKey] = useState('fri');

  return (
    <LineChart
      accessibilityLabel="Visits this week"
      data={visits}
      formatValue={(value) => `${value} visits`}
      onSelect={(day) => setSelectedKey(day.key)}
      selectedKey={selectedKey}
    />
  );
}
