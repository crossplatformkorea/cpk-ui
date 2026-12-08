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
  Input,
  Label,
  Switch,
  TamaguiProvider,
  Text,
} from 'tamagui';

import {tamaguiConfig} from '../../tamagui.config';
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
      <TamaguiProvider
        config={tamaguiConfig}
        defaultTheme={dark ? 'dark' : 'light'}
      >
        {children}
      </TamaguiProvider>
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
          <Text flex={1}>{label}</Text>
          <Button onPress={noop}>Open</Button>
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
          <Label htmlFor={`field-${index}`}>{label}</Label>
          <Input
            id={`field-${index}`}
            placeholder="Value"
            value={form.values[index]}
            onChangeText={(value) => form.setValue(index, value)}
          />
        </View>
      ))}
      {FORM_CHECKBOXES.map((label, index) => (
        <View key={label} style={layout.row}>
          <Checkbox
            id={`option-${index}`}
            checked={form.checked[index]}
            onCheckedChange={() => form.toggleChecked(index)}
          >
            <Checkbox.Indicator>
              <Text>✓</Text>
            </Checkbox.Indicator>
          </Checkbox>
          <Label htmlFor={`option-${index}`}>{label}</Label>
        </View>
      ))}
      {FORM_SWITCHES.map((label, index) => (
        <View key={label} style={layout.row}>
          <Label flex={1} htmlFor={`setting-${index}`}>
            {label}
          </Label>
          <Switch
            id={`setting-${index}`}
            checked={form.on[index]}
            onCheckedChange={() => form.toggleOn(index)}
          >
            <Switch.Thumb />
          </Switch>
        </View>
      ))}
      <Button onPress={noop}>Submit</Button>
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
            <Button onPress={noop}>{label}</Button>
          </View>
        ))}
      </View>
    </View>
  );
}

const implementation: Implementation = {
  name: 'tamagui',
  themes: true,
  Provider,
  useSetDark,
  List,
  Form,
  Update,
};

export default implementation;
