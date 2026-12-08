import {useState} from 'react';
import {View} from 'react-native';

import {Button} from '../../uis/Button/Button';
import {Typography} from '../../uis/Typography/Typography';
import {ErrorBoundary} from './ErrorBoundary';

function Report({broken}: {broken: boolean}) {
  if (broken) {
    throw new Error('The report data is not valid');
  }

  return <Typography.Body2>Sales are up 12% this month.</Typography.Body2>;
}

export default function ReportScreen() {
  const [broken, setBroken] = useState(false);
  // A new key remounts the boundary, which clears the error.
  const [attempt, setAttempt] = useState(0);

  const retry = () => {
    setBroken(false);
    setAttempt(attempt + 1);
  };

  return (
    <View style={{alignItems: 'flex-start', gap: 12}}>
      <ErrorBoundary
        fallback={
          <View accessibilityRole="alert" style={{gap: 8}}>
            <Typography.Body2>The report could not be shown.</Typography.Body2>
            <Button onPress={retry} text="Try again" />
          </View>
        }
        key={attempt}
        onError={(error) => console.warn('Report failed:', error.message)}
      >
        <Report broken={broken} />
      </ErrorBoundary>
      <Button
        onPress={() => setBroken(true)}
        text="Load broken data"
        type="outlined"
      />
    </View>
  );
}
