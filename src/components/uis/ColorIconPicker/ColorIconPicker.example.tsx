import {useState} from 'react';

import {
  ColorIconPicker,
  type ColorIconPickerColor,
  type ColorIconPickerIcon,
  type ColorIconPickerValue,
} from './ColorIconPicker';

const colors: ColorIconPickerColor[] = [
  {value: 'red', color: '#D93B3B', accessibilityLabel: 'Red'},
  {value: 'orange', color: '#E8833A', accessibilityLabel: 'Orange'},
  {value: 'green', color: '#128845', accessibilityLabel: 'Green'},
  {value: 'blue', color: '#2C73DD', accessibilityLabel: 'Blue'},
  {value: 'purple', color: '#9B4DE8', accessibilityLabel: 'Purple'},
];

const icons: ColorIconPickerIcon[] = [
  {value: 'Coffee', label: 'Cafe', group: 'Spending'},
  {value: 'ShoppingCart', label: 'Groceries', group: 'Spending'},
  {value: 'Bus', label: 'Transport', group: 'Spending'},
  {value: 'House', label: 'Rent', group: 'Spending'},
  {value: 'Wallet', label: 'Salary', group: 'Income'},
  {value: 'Gift', label: 'Gift', group: 'Income'},
];

export default function CategoryIdentity() {
  const [identity, setIdentity] = useState<ColorIconPickerValue>({
    color: 'blue',
    icon: 'Coffee',
  });

  return (
    <ColorIconPicker
      colors={colors}
      icons={icons}
      onValueChange={setIdentity}
      searchable
      value={identity}
    />
  );
}
