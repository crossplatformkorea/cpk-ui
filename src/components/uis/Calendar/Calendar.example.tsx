import {useState} from 'react';
import {View} from 'react-native';

import {Typography} from '../Typography/Typography';
import {Calendar, type CalendarDateKey} from './Calendar';

// Fixed so that the example always opens on the same month. Leave `today`
// out to follow the clock of the device.
const TODAY = '2026-03-09';

export default function BookingDatePicker() {
  const [checkIn, setCheckIn] = useState<CalendarDateKey | null>('2026-03-12');

  return (
    <View style={{gap: 12}}>
      <Calendar
        defaultMonth={TODAY}
        minDate={TODAY}
        onChange={(_date, key) => setCheckIn(key)}
        today={TODAY}
        value={checkIn}
      />
      <Typography.Body2>
        {checkIn ? `Check-in on ${checkIn}` : 'Choose a check-in date'}
      </Typography.Body2>
    </View>
  );
}
