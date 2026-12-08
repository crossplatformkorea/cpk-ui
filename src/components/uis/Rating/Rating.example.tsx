import {useState} from 'react';
import {View} from 'react-native';

import {Typography} from '../Typography/Typography';
import {Rating} from './Rating';

const FIRST_SCORE = 4;

export default function OrderReview() {
  const [score, setScore] = useState(FIRST_SCORE);

  return (
    <View style={{gap: 8}}>
      <Typography.Body2>How was your order?</Typography.Body2>
      <Rating
        accessibilityLabel="Order rating"
        initialRating={FIRST_SCORE}
        onRatingUpdate={setScore}
        size="large"
      />
      <Typography.Body3>{score} out of 5</Typography.Body3>
    </View>
  );
}
