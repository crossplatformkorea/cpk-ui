import React, {type ReactElement, type ReactNode} from 'react';
import {
  Pressable,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
  type PressableStateCallbackType,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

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

const styles = StyleSheet.create({
  button: {
    backgroundColor: '#1b1b1b',
    borderRadius: 4,
    paddingHorizontal: 16,
    paddingVertical: 10,
    alignItems: 'center',
  },
  pressed: {opacity: 0.7},
  buttonText: {color: '#ffffff', fontSize: 14},
  text: {color: '#1b1b1b', fontSize: 14},
  label: {color: '#1b1b1b', fontSize: 14, marginBottom: 4},
  input: {
    borderColor: '#8c8c8c',
    borderRadius: 4,
    borderWidth: 1,
    color: '#1b1b1b',
    fontSize: 16,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  box: {
    alignItems: 'center',
    borderColor: '#1b1b1b',
    borderRadius: 2,
    borderWidth: 1,
    height: 20,
    justifyContent: 'center',
    marginRight: 8,
    width: 20,
  },
  boxChecked: {backgroundColor: '#1b1b1b'},
  mark: {color: '#ffffff', fontSize: 12},
});

function buttonStyle({
  pressed,
}: PressableStateCallbackType): StyleProp<ViewStyle> {
  return [styles.button, pressed && styles.pressed];
}

function Button({
  title,
  onPress,
}: {
  title: string;
  onPress: () => void;
}): ReactElement {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={buttonStyle}>
      <Text style={styles.buttonText}>{title}</Text>
    </Pressable>
  );
}

function Checkbox({
  checked,
  label,
  onPress,
}: {
  checked: boolean;
  label: string;
  onPress: () => void;
}): ReactElement {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{checked}}
      onPress={onPress}
      style={layout.row}
    >
      <View style={[styles.box, checked && styles.boxChecked]}>
        {checked ? <Text style={styles.mark}>✓</Text> : null}
      </View>
      <Text style={styles.text}>{label}</Text>
    </Pressable>
  );
}

function Provider({children}: {children: ReactNode}): ReactElement {
  return <>{children}</>;
}

function useSetDark(): (dark: boolean) => void {
  return noop;
}

function List(): ReactElement {
  return (
    <View style={layout.screen}>
      {LIST_ROWS.map((label) => (
        <View key={label} style={layout.row}>
          <Text style={[styles.text, layout.rowLabel]}>{label}</Text>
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
          <Text style={styles.label}>{label}</Text>
          <TextInput
            accessibilityLabel={label}
            placeholder="Value"
            value={form.values[index]}
            onChangeText={(value) => form.setValue(index, value)}
            style={styles.input}
          />
        </View>
      ))}
      {FORM_CHECKBOXES.map((label, index) => (
        <View key={label} style={layout.field}>
          <Checkbox
            checked={form.checked[index]}
            label={label}
            onPress={() => form.toggleChecked(index)}
          />
        </View>
      ))}
      {FORM_SWITCHES.map((label, index) => (
        <View key={label} style={layout.row}>
          <Text style={[styles.text, layout.rowLabel]}>{label}</Text>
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
      <Text style={styles.text}>{`Count ${tick}`}</Text>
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
  name: 'plain',
  themes: false,
  Provider,
  useSetDark,
  List,
  Form,
  Update,
};

export default implementation;
