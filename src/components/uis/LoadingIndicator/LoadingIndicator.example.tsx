import {useState} from 'react';
import {View} from 'react-native';

import {Button} from '../Button/Button';
import {Typography} from '../Typography/Typography';
import {LoadingIndicator} from './LoadingIndicator';

export default function InboxRefresh() {
  const [loading, setLoading] = useState(false);

  const refresh = () => {
    setLoading(true);
    // Stands in for a request to your server.
    setTimeout(() => setLoading(false), 2000);
  };

  return (
    <View style={{alignItems: 'flex-start', gap: 16}}>
      <Button disabled={loading} onPress={refresh} text="Refresh inbox" />
      <View
        accessibilityState={{busy: loading}}
        aria-busy={loading}
        style={{minHeight: 40}}
      >
        {loading ? (
          <LoadingIndicator accessibilityLabel="Loading messages" />
        ) : (
          <Typography.Body2>3 new messages</Typography.Body2>
        )}
      </View>
    </View>
  );
}
