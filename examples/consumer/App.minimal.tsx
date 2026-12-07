import React, {type ReactElement} from 'react';
import {View} from 'react-native';
// Subpath imports: the app bundles these components and what they need,
// instead of the whole library.
import {Button} from 'cpk-ui/Button';
import {CpkProvider, useCPK} from 'cpk-ui/providers';
import {Typography} from 'cpk-ui/Typography';

function Home(): ReactElement {
  const {snackbar, theme} = useCPK();

  return (
    <View style={{flex: 1, backgroundColor: theme.bg.basic, padding: 24}}>
      <Typography.Heading1>cpk-ui</Typography.Heading1>
      <Button text="Save" onPress={() => snackbar.open({text: 'Saved'})} />
    </View>
  );
}

export default function App(): ReactElement {
  return (
    <CpkProvider>
      <Home />
    </CpkProvider>
  );
}
