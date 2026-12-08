import {useState} from 'react';

import {RadioGroup} from './RadioGroup';

const speeds = ['standard', 'express', 'pickup'];
const speedLabels = ['Standard', 'Express', 'Pick up in store'];

export default function DeliverySpeed() {
  const [speed, setSpeed] = useState('standard');

  return (
    <RadioGroup
      data={speeds}
      labels={speedLabels}
      selectValue={setSpeed}
      selectedValue={speed}
      title="Delivery"
    />
  );
}
