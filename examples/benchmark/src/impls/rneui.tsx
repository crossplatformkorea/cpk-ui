import React, {type ReactElement, type ReactNode} from 'react';
import {View} from 'react-native';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {
  Button,
  CheckBox,
  Input,
  Switch,
  Text,
  ThemeProvider,
  createTheme,
  useThemeMode,
} from '@rneui/themed';

import {
  FORM_CHECKBOXES,
  FORM_FIELDS,
  FORM_SWITCHES,
  LIST_ROWS,
  UPDATE_BUTTONS,
  layout,
  noop,
  type Implementation,
} from '../screens';
import {useForm} from '../useForm';

const theme = createTheme({mode: 'light'});

function Provider({children}: {children: ReactNode}): ReactElement {
  return (
    <SafeAreaProvider>
      <ThemeProvider theme={theme}>{children}</ThemeProvider>
    </SafeAreaProvider>
  );
}

function useSetDark(): (dark: boolean) => void {
  const {setMode} = useThemeMode();

  return (dark) => setMode(dark ? 'dark' : 'light');
}

function List(): ReactElement {
  return (
    <View style={layout.screen}>
      {LIST_ROWS.map((label) => (
        <View key={label} style={layout.row}>
          <Text style={layout.rowLabel}>{label}</Text>
          <Button title="Open" onPress={noop} />
        </View>
      ))}
    </View>
  );
}

function Form(): ReactElement {
  const form = useForm();

  return (
    <View style={layout.screen}>
      {FORM_FIELDS.map((label, index) => (
        <View key={label} style={layout.field}>
          <Input
            label={label}
            placeholder="Value"
            value={form.values[index]}
            onChangeText={(value) => form.setValue(index, value)}
          />
        </View>
      ))}
      {FORM_CHECKBOXES.map((label, index) => (
        <View key={label} style={layout.field}>
          <CheckBox
            checked={form.checked[index]}
            title={label}
            onPress={() => form.toggleChecked(index)}
          />
        </View>
      ))}
      {FORM_SWITCHES.map((label, index) => (
        <View key={label} style={layout.row}>
          <Text style={layout.rowLabel}>{label}</Text>
          <Switch
            accessibilityLabel={label}
            value={form.on[index]}
            onValueChange={() => form.toggleOn(index)}
          />
        </View>
      ))}
      <Button title="Submit" onPress={noop} />
    </View>
  );
}

function Update({tick}: {tick: number}): ReactElement {
  return (
    <View style={layout.screen}>
      <Text>{`Count ${tick}`}</Text>
      <View style={layout.grid}>
        {UPDATE_BUTTONS.map((label) => (
          <View key={label} style={layout.cell}>
            <Button title={label} onPress={noop} />
          </View>
        ))}
      </View>
    </View>
  );
}

const implementation: Implementation = {
  name: 'rneui',
  themes: true,
  Provider,
  useSetDark,
  List,
  Form,
  Update,
};

export default implementation;
