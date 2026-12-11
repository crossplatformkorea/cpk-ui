import {useState} from 'react';
import {View} from 'react-native';

import {OptionList, type OptionListItem} from './OptionList';

const currencies: OptionListItem<string>[] = [
  {value: 'krw', text: 'Korean won'},
  {value: 'jpy', text: 'Japanese yen'},
  {value: 'usd', text: 'US dollar'},
  {value: 'eur', text: 'Euro'},
  {value: 'gbp', text: 'Pound sterling'},
];

export default function CurrencyList() {
  const [currency, setCurrency] = useState('krw');

  return (
    <View style={{height: 320}}>
      <OptionList
        accessibilityLabel="Currency"
        onValueChange={setCurrency}
        searchable
        searchPlaceholder="Search currencies"
        selectedValue={currency}
        style={{flex: 1}}
        values={currencies}
      />
    </View>
  );
}
