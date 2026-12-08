import {View} from 'react-native';

import {Typography} from '../Typography/Typography';
import {Avatar} from './Avatar';

const reviewers = [
  {name: 'Ada Lovelace', role: 'Owner'},
  {name: 'Grace Hopper', role: 'Reviewer'},
  {name: 'Alan Turing', role: 'Reviewer'},
];

export default function ReviewerList() {
  return (
    <View style={{gap: 16}}>
      {reviewers.map(({name, role}) => (
        <View
          key={name}
          style={{alignItems: 'center', flexDirection: 'row', gap: 12}}
        >
          <Avatar name={name} />
          <View>
            <Typography.Body2>{name}</Typography.Body2>
            <Typography.Body4>{role}</Typography.Body4>
          </View>
        </View>
      ))}
    </View>
  );
}
