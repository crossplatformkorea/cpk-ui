import {useState} from 'react';
import {View} from 'react-native';

import {Chip} from './Chip';

const categories = ['Shoes', 'Jackets', 'Bags', 'Accessories'];

export default function CategoryFilter() {
  const [selected, setSelected] = useState(['Jackets']);

  const toggle = (category: string): void => {
    setSelected((current) =>
      current.includes(category)
        ? current.filter((item) => item !== category)
        : [...current, category],
    );
  };

  return (
    <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8}}>
      {categories.map((category) => (
        <Chip
          key={category}
          onPress={() => toggle(category)}
          selected={selected.includes(category)}
          text={category}
        />
      ))}
    </View>
  );
}
