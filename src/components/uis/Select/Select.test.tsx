import React, {type ReactElement} from 'react';
import {AccessibilityInfo, StyleSheet} from 'react-native';
import {act, fireEvent, render, screen} from '@testing-library/react-native';

import {createComponent} from '../../../../test/testUtils';
import {light} from '../../../utils/colors';
import {Select, type SelectProps} from './Select';

const values = [
  {value: 'kr', text: 'South Korea'},
  {value: 'jp', text: 'Japan'},
  {value: 'aq', text: 'Antarctica', disabled: true},
];

const Component = (props?: Partial<SelectProps<string>>): ReactElement =>
  createComponent(<Select label="Country" values={values} {...props} />);

const field = (): ReturnType<typeof screen.getByTestId> =>
  screen.getByTestId('select-field', {includeHiddenElements: true});

// The open list is a modal view, which hides everything else from queries.
const option = (value: string): ReturnType<typeof screen.getByTestId> =>
  screen.getByTestId(`select-option-${value}`, {includeHiddenElements: true});

const fieldTextColor = (text: string): unknown =>
  StyleSheet.flatten(screen.getByText(text).props.style).color;

describe('[Select]', () => {
  beforeEach(() => {
    // Reduced motion makes the sheet open and close without timers.
    jest
      .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
      .mockResolvedValue(true);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  // The list's sheet reads the reduced-motion setting when it mounts. Wait
  // for it, so the update lands inside act.
  const renderSelect = async (
    props?: Partial<SelectProps<string>>,
  ): Promise<void> => {
    render(Component(props));
    await act(async () => {});
  };

  const open = (): void => {
    fireEvent.press(field());
  };

  describe('field', () => {
    it('shows the label and the placeholder while nothing is selected', async () => {
      await renderSelect({placeholder: 'Choose a country'});

      expect(screen.getByText('Country')).toBeTruthy();
      expect(fieldTextColor('Choose a country')).toBe(light.text.placeholder);
    });

    it('shows the text of the selected value', async () => {
      await renderSelect({selectedValue: 'jp'});

      expect(fieldTextColor('Japan')).toBe(light.text.basic);
    });

    it('shows an error below a red line', async () => {
      await renderSelect({error: 'Choose a country to continue'});

      expect(screen.getByText('Choose a country to continue')).toBeTruthy();
      expect(StyleSheet.flatten(field().props.style).borderBottomColor).toBe(
        light.text.validation,
      );
    });

    it('is at least 44 points tall', async () => {
      await renderSelect();

      expect(StyleSheet.flatten(field().props.style).minHeight).toBe(44);
    });
  });

  it('is as wide as its text where nothing stretches the field', () => {
    render(Component({placeholder: 'Choose a country'}));

    const style = StyleSheet.flatten(
      screen.getByText('Choose a country').props.style,
    );

    // `flex: 1` starts from no width, which cuts the text to an ellipsis.
    expect(style).toMatchObject({flexGrow: 1, flexShrink: 1});
    expect(style.flex).toBeUndefined();
  });

  it('lets a `flex` in `styles.text` replace that default', () => {
    render(
      Component({
        placeholder: 'Choose a country',
        styles: {text: {flex: 0, width: 80}},
      }),
    );

    const style = StyleSheet.flatten(
      screen.getByText('Choose a country').props.style,
    );

    expect(style).toMatchObject({flex: 0, width: 80});
    expect(style.flexGrow).toBeUndefined();
  });

  describe('choosing', () => {
    it('keeps the list closed until the field is pressed', async () => {
      await renderSelect();

      expect(screen.queryByTestId('select-option-kr')).toBeNull();

      open();

      expect(option('kr')).toBeTruthy();
    });

    it('reports the chosen value and closes the list', async () => {
      const onValueChange = jest.fn();

      await renderSelect({onValueChange});
      open();
      fireEvent.press(option('jp'));

      expect(onValueChange).toHaveBeenCalledWith('jp');
      expect(
        screen.queryByTestId('select-option-jp', {includeHiddenElements: true}),
      ).toBeNull();
    });

    it('closes without reporting when the current value is chosen again', async () => {
      const onValueChange = jest.fn();

      await renderSelect({onValueChange, selectedValue: 'kr'});
      open();
      fireEvent.press(option('kr'));

      expect(onValueChange).not.toHaveBeenCalled();
      expect(
        screen.queryByTestId('select-option-kr', {includeHiddenElements: true}),
      ).toBeNull();
    });

    it('closes without a change when the list is dismissed', async () => {
      const onValueChange = jest.fn();

      await renderSelect({onValueChange});
      open();
      fireEvent.press(
        screen.getByTestId('select-sheet-backdrop', {
          includeHiddenElements: true,
        }),
      );

      expect(onValueChange).not.toHaveBeenCalled();
      expect(
        screen.queryByTestId('select-option-kr', {includeHiddenElements: true}),
      ).toBeNull();
      expect(field().props.accessibilityState.expanded).toBe(false);
    });

    it('ignores a disabled option', async () => {
      const onValueChange = jest.fn();

      await renderSelect({onValueChange});
      open();
      fireEvent.press(option('aq'));

      expect(onValueChange).not.toHaveBeenCalled();
      expect(option('aq')).toBeTruthy();
    });

    it('does not open while disabled', async () => {
      await renderSelect({disabled: true});
      open();

      expect(
        screen.queryByTestId('select-option-kr', {includeHiddenElements: true}),
      ).toBeNull();
    });
  });

  describe('accessibility', () => {
    it('is a combobox named by its label, with its value and state', async () => {
      await renderSelect({selectedValue: 'jp'});

      expect(field().props).toMatchObject({
        accessibilityRole: 'combobox',
        accessibilityLabel: 'Country',
        accessibilityValue: {text: 'Japan'},
        accessibilityState: {disabled: false, expanded: false},
      });

      open();

      expect(field().props.accessibilityState).toEqual({
        disabled: false,
        expanded: true,
      });
    });

    it('reads the placeholder as its value while nothing is selected', async () => {
      await renderSelect({placeholder: 'Choose a country'});

      expect(field().props.accessibilityValue).toEqual({
        text: 'Choose a country',
      });
    });

    it('works without a visible label', async () => {
      await renderSelect({
        label: undefined,
        accessibilityLabel: 'Country',
        selectedValue: 'kr',
      });
      open();

      // Only the field and the option say "South Korea": there is no title.
      expect(
        screen.queryByText('Country', {includeHiddenElements: true}),
      ).toBeNull();
      expect(field().props.accessibilityLabel).toBe('Country');
      expect(
        screen.getByTestId('select-sheet-sheet', {includeHiddenElements: true})
          .props.accessibilityLabel,
      ).toBe('Country');
    });

    it('prefers an explicit accessibility label', async () => {
      await renderSelect({accessibilityLabel: 'Shipping country'});

      expect(field().props.accessibilityLabel).toBe('Shipping country');
    });

    it('marks the selected and the disabled options', async () => {
      await renderSelect({selectedValue: 'kr'});
      open();

      expect(option('kr').props).toMatchObject({
        accessibilityRole: 'radio',
        accessibilityState: {checked: true, disabled: false},
      });
      expect(option('jp').props.accessibilityState).toEqual({
        checked: false,
        disabled: false,
      });
      expect(option('aq').props.accessibilityState).toEqual({
        checked: false,
        disabled: true,
      });
    });
  });
});
