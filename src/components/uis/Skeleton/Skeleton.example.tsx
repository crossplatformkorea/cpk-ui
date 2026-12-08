import {useState} from 'react';
import {View} from 'react-native';

import {Button} from '../Button/Button';
import {Typography} from '../Typography/Typography';
import {Skeleton} from './Skeleton';

export default function ArticlePreview() {
  const [loading, setLoading] = useState(true);

  return (
    <View style={{gap: 16}}>
      {loading ? (
        <View
          accessibilityLabel="Loading article"
          accessibilityState={{busy: true}}
          accessible
          aria-busy
          role="status"
          style={{gap: 8}}
        >
          <Skeleton height={24} width="50%" />
          <Skeleton />
          <Skeleton width="80%" />
        </View>
      ) : (
        <View style={{gap: 8}}>
          <Typography.Heading5>Release notes</Typography.Heading5>
          <Typography.Body2>
            This version adds offline drafts and faster search.
          </Typography.Body2>
        </View>
      )}
      <Button
        onPress={() => setLoading(!loading)}
        style={{alignSelf: 'flex-start'}}
        text={loading ? 'Finish loading' : 'Load again'}
        type="outlined"
      />
    </View>
  );
}
