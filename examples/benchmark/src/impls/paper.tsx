import React, {
  createContext,
  useContext,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';
import {View} from 'react-native';
import {
  Button,
  Checkbox,
  PaperProvider,
  Switch,
  Text,
  TextInput,
} from 'react-native-paper';
// The Babel plugin of react-native-paper rewrites the import above so that
// only these components are bundled. It has no mapping for the two themes:
// imported from the package root, they would bundle the whole library.
import {
  MD3DarkTheme,
  MD3LightTheme,
} from 'react-native-paper/lib/module/styles/themes';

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

const SetDark = createContext<(dark: boolean) => void>(noop);

function Provider({children}: {children: ReactNode}): ReactElement {
  const [dark, setDark] = useState(false);

  return (
    <SetDark.Provider value={setDark}>
      <PaperProvider theme={dark ? MD3DarkTheme : MD3LightTheme}>
        {children}
      </PaperProvider>
    </SetDark.Provider>
  );
}

function useSetDark(): (dark: boolean) => void {
  return useContext(SetDark);
}

function List(): ReactElement {
  return (
    <View style={layout.screen}>
      {LIST_ROWS.map((label) => (
        <View key={label} style={layout.row}>
          <Text variant="bodyMedium" style={layout.rowLabel}>
            {label}
          </Text>
          <Button mode="contained" onPress={noop}>
            Open
          </Button>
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
          <TextInput
            mode="outlined"
            label={label}
            placeholder="Value"
            value={form.values[index]}
            onChangeText={(value) => form.setValue(index, value)}
          />
        </View>
      ))}
      {FORM_CHECKBOXES.map((label, index) => (
        <View key={label} style={layout.field}>
          <Checkbox.Item
            label={label}
            status={form.checked[index] ? 'checked' : 'unchecked'}
            onPress={() => form.toggleChecked(index)}
          />
        </View>
      ))}
      {FORM_SWITCHES.map((label, index) => (
        <View key={label} style={layout.row}>
          <Text variant="bodyMedium" style={layout.rowLabel}>
            {label}
          </Text>
          <Switch
            accessibilityLabel={label}
            value={form.on[index]}
            onValueChange={() => form.toggleOn(index)}
          />
        </View>
      ))}
      <Button mode="contained" onPress={noop}>
        Submit
      </Button>
    </View>
  );
}

function Update({tick}: {tick: number}): ReactElement {
  return (
    <View style={layout.screen}>
      <Text variant="bodyMedium">{`Count ${tick}`}</Text>
      <View style={layout.grid}>
        {UPDATE_BUTTONS.map((label) => (
          <View key={label} style={layout.cell}>
            <Button mode="contained" onPress={noop}>
              {label}
            </Button>
          </View>
        ))}
      </View>
    </View>
  );
}

const implementation: Implementation = {
  name: 'paper',
  themes: true,
  Provider,
  useSetDark,
  List,
  Form,
  Update,
};

export default implementation;
