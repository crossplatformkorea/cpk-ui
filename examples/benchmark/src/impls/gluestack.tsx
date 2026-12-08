import React, {
  createContext,
  useContext,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';
import {View} from 'react-native';
import {config} from '@gluestack-ui/config';
import {
  Button,
  ButtonText,
  Checkbox,
  CheckboxIcon,
  CheckboxIndicator,
  CheckboxLabel,
  CheckIcon,
  FormControl,
  FormControlLabel,
  FormControlLabelText,
  GluestackUIProvider,
  Input,
  InputField,
  Switch,
  Text,
} from '@gluestack-ui/themed';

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
      <GluestackUIProvider config={config} colorMode={dark ? 'dark' : 'light'}>
        {children}
      </GluestackUIProvider>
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
          <Button onPress={noop}>
            <ButtonText>Open</ButtonText>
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
          <FormControl>
            <FormControlLabel>
              <FormControlLabelText>{label}</FormControlLabelText>
            </FormControlLabel>
            <Input>
              <InputField
                placeholder="Value"
                value={form.values[index]}
                onChangeText={(value: string) => form.setValue(index, value)}
              />
            </Input>
          </FormControl>
        </View>
      ))}
      {FORM_CHECKBOXES.map((label, index) => (
        <View key={label} style={layout.field}>
          <Checkbox
            aria-label={label}
            value={label}
            isChecked={form.checked[index]}
            onChange={() => form.toggleChecked(index)}
          >
            <CheckboxIndicator mr="$2">
              <CheckboxIcon as={CheckIcon} />
            </CheckboxIndicator>
            <CheckboxLabel>{label}</CheckboxLabel>
          </Checkbox>
        </View>
      ))}
      {FORM_SWITCHES.map((label, index) => (
        <View key={label} style={layout.row}>
          <Text flex={1}>{label}</Text>
          <Switch
            aria-label={label}
            value={form.on[index]}
            onToggle={() => form.toggleOn(index)}
          />
        </View>
      ))}
      <Button onPress={noop}>
        <ButtonText>Submit</ButtonText>
      </Button>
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
            <Button onPress={noop}>
              <ButtonText>{label}</ButtonText>
            </Button>
          </View>
        ))}
      </View>
    </View>
  );
}

const implementation: Implementation = {
  name: 'gluestack',
  themes: true,
  Provider,
  useSetDark,
  List,
  Form,
  Update,
};

export default implementation;
