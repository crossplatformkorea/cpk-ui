import {useState} from 'react';

import {Button} from '../Button/Button';
import {Typography} from '../Typography/Typography';
import {Card} from './Card';

export default function OrderCard() {
  const [tracking, setTracking] = useState(false);

  return (
    <Card styles={{content: {gap: 8}}}>
      <Typography.Heading5>Order 1042</Typography.Heading5>
      <Typography.Body3>Three items, arriving Thursday</Typography.Body3>
      {tracking ? (
        <Typography.Body3>Out for delivery since 9:40</Typography.Body3>
      ) : null}
      <Button
        onPress={() => setTracking((value) => !value)}
        text={tracking ? 'Hide tracking' : 'Track order'}
        type="outlined"
      />
    </Card>
  );
}
