import {
  getButtonAccessibilityProps,
  getCheckboxAccessibilityProps,
  getExpandableAccessibilityProps,
  getRadioAccessibilityProps,
  getSwitchAccessibilityProps,
  getTextInputAccessibilityProps,
} from './accessibility';

describe('[utils] accessibility', () => {
  it('describes buttons, and only reports selected when pressed is known', () => {
    expect(getButtonAccessibilityProps('Save')).toEqual({
      accessibilityRole: 'button',
      accessibilityLabel: 'Save',
      accessibilityState: {disabled: false},
    });
    expect(getButtonAccessibilityProps('Save', true, false)).toEqual({
      accessibilityRole: 'button',
      accessibilityLabel: 'Save',
      accessibilityState: {disabled: true, selected: false},
    });
  });

  it('describes checkboxes, radios and switches with their state', () => {
    expect(getCheckboxAccessibilityProps('Agree', true)).toEqual({
      accessibilityRole: 'checkbox',
      accessibilityLabel: 'Agree',
      accessibilityState: {checked: true, disabled: false},
    });
    expect(getRadioAccessibilityProps('Small', false, true)).toEqual({
      accessibilityRole: 'radio',
      accessibilityLabel: 'Small',
      accessibilityState: {selected: false, disabled: true},
    });
    expect(getSwitchAccessibilityProps('Dark mode', true)).toEqual({
      accessibilityRole: 'switch',
      accessibilityLabel: 'Dark mode',
      accessibilityState: {checked: true, disabled: false},
    });
  });

  it('leaves the text input role to the native TextInput', () => {
    expect(getTextInputAccessibilityProps('Email', 'name@example.com')).toEqual(
      {
        accessibilityLabel: 'Email',
        accessibilityHint: 'name@example.com',
      },
    );
    expect(getTextInputAccessibilityProps('Email')).toEqual({
      accessibilityLabel: 'Email',
    });
  });

  it('announces required and invalid through the hint instead of unrelated states', () => {
    const props = getTextInputAccessibilityProps(
      'Email',
      'name@example.com',
      true,
      true,
    );

    expect(props.accessibilityHint).toBe('name@example.com. Required. Invalid');
    expect(props.accessibilityState).toBeUndefined();
    expect(props.accessibilityRole).toBeUndefined();
    expect(
      getTextInputAccessibilityProps('Email', undefined, true)
        .accessibilityHint,
    ).toBe('Required');
  });

  it('says required and invalid in the words it is given', () => {
    expect(
      getTextInputAccessibilityProps('Email', undefined, true, true, {
        required: 'Obligatoire',
        invalid: 'Non valide',
      }).accessibilityHint,
    ).toBe('Obligatoire. Non valide');
  });

  it('describes expandable sections with a matching hint', () => {
    expect(getExpandableAccessibilityProps('Details', false)).toEqual({
      accessibilityRole: 'button',
      accessibilityLabel: 'Details',
      accessibilityState: {expanded: false},
      accessibilityHint: 'Double tap to expand',
    });
    expect(
      getExpandableAccessibilityProps('Details', true).accessibilityHint,
    ).toBe('Double tap to collapse');
  });
});
