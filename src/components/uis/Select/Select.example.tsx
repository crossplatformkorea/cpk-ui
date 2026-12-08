import {useState} from 'react';

import {Select, type SelectItem} from './Select';

const countries: SelectItem<string>[] = [
  {value: 'kr', text: 'South Korea'},
  {value: 'jp', text: 'Japan'},
  {value: 'us', text: 'United States'},
];

export default function CountryField() {
  const [country, setCountry] = useState<string>();

  return (
    <Select
      label="Country"
      onValueChange={setCountry}
      placeholder="Choose a country"
      selectedValue={country}
      values={countries}
    />
  );
}
