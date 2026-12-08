import React, {type ReactElement, type ReactNode} from 'react';
import {View} from 'react-native';
// Subpath imports, as the cpk-ui README recommends for a small bundle. The
// benchmark script builds the same file again with every name imported from
// the package root.
import {Button} from 'cpk-ui/Button';
import {Checkbox} from 'cpk-ui/Checkbox';
import {EditText} from 'cpk-ui/EditText';
import {CpkProvider, useCPK} from 'cpk-ui/providers';
import {SwitchToggle} from 'cpk-ui/SwitchToggle';
import {Typography} from 'cpk-ui/Typography';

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

function Provider({children}: {children: ReactNode}): ReactElement {
  return (
    <CpkProvider themeConfig={{initialThemeType: 'light'}}>
      <>{children}</>
    </CpkProvider>
  );
}

function useSetDark(): (dark: boolean) => void {
  const {changeThemeType} = useCPK();

  return (dark) => changeThemeType(dark ? 'dark' : 'light');
}

function List(): ReactElement {
  return (
    <View style={layout.screen}>
      {LIST_ROWS.map((label) => (
        <View key={label} style={layout.row}>
          <Typography.Body2 style={layout.rowLabel}>{label}</Typography.Body2>
          <Button text="Open" onPress={noop} />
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
          <EditText
            decoration="boxed"
            label={label}
            placeholder="Value"
            value={form.values[index]}
            onChangeText={(value) => form.setValue(index, value)}
          />
        </View>
      ))}
      {FORM_CHECKBOXES.map((label, index) => (
        <View key={label} style={layout.field}>
          <Checkbox
            checked={form.checked[index]}
            text={label}
            onPress={() => form.toggleChecked(index)}
          />
        </View>
      ))}
      {FORM_SWITCHES.map((label, index) => (
        <View key={label} style={layout.row}>
          <Typography.Body2 style={layout.rowLabel}>{label}</Typography.Body2>
          <SwitchToggle
            accessibilityLabel={label}
            isOn={form.on[index]}
            onPress={() => form.toggleOn(index)}
          />
        </View>
      ))}
      <Button text="Submit" onPress={noop} />
    </View>
  );
}

function Update({tick}: {tick: number}): ReactElement {
  return (
    <View style={layout.screen}>
      <Typography.Body2>{`Count ${tick}`}</Typography.Body2>
      <View style={layout.grid}>
        {UPDATE_BUTTONS.map((label) => (
          <View key={label} style={layout.cell}>
            <Button text={label} onPress={noop} />
          </View>
        ))}
      </View>
    </View>
  );
}

const implementation: Implementation = {
  name: 'cpk-ui',
  themes: true,
  Provider,
  useSetDark,
  List,
  Form,
  Update,
};

export default implementation;
