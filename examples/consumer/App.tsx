import React, {type ReactElement} from 'react';
import {View} from 'react-native';
import {Button, CpkProvider, Typography, useCPK} from 'cpk-ui';
// A deep import: the path existing apps may already use.
import {Checkbox} from 'cpk-ui/components/uis/Checkbox/Checkbox';
import {pretendard} from 'cpk-ui/fonts/pretendard';

function Home(): ReactElement {
  const {snackbar, theme} = useCPK();

  return (
    <View style={{flex: 1, backgroundColor: theme.bg.basic, padding: 24}}>
      <Typography.Heading1>cpk-ui</Typography.Heading1>
      <Checkbox checked={true} onPress={() => {}} />
      <Button text="Save" onPress={() => snackbar.open({text: 'Saved'})} />
    </View>
  );
}

export default function App(): ReactElement {
  return (
    <CpkProvider font={pretendard}>
      <Home />
    </CpkProvider>
  );
}
