import React, {type ReactElement} from 'react';
import {AccessibilityInfo, Platform, StyleSheet} from 'react-native';
import {
  act,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react-native';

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

    it('announces an error on iOS when it appears', async () => {
      const announce = jest
        .spyOn(AccessibilityInfo, 'announceForAccessibility')
        .mockImplementation(() => undefined);

      await renderSelect();
      expect(announce).not.toHaveBeenCalled();

      screen.rerender(Component({error: 'Choose a country to continue'}));
      screen.rerender(Component({error: 'Choose a country to continue'}));

      expect(announce).toHaveBeenCalledTimes(1);
      expect(announce).toHaveBeenCalledWith('Choose a country to continue');
    });

    it('shows an error in a polite live region that was there before it', async () => {
      jest.replaceProperty(Platform, 'OS', 'android');

      const announce = jest
        .spyOn(AccessibilityInfo, 'announceForAccessibility')
        .mockImplementation(() => undefined);
      const liveRegion = (): ReturnType<typeof screen.getByTestId> =>
        screen.root.find(
          (node) =>
            typeof node.type === 'string' &&
            node.props.accessibilityLiveRegion === 'polite',
        );

      await renderSelect();
      // An empty region takes no part in the layout.
      expect(StyleSheet.flatten(liveRegion().props.style)).toEqual({
        position: 'absolute',
      });

      screen.rerender(Component({error: 'Choose a country to continue'}));

      expect(
        within(liveRegion()).getByText('Choose a country to continue'),
      ).toBeTruthy();
      expect(StyleSheet.flatten(liveRegion().props.style)).toBeUndefined();
      expect(announce).not.toHaveBeenCalled();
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

  describe('search', () => {
    const hidden = {includeHiddenElements: true};
    const search = (text: string): void => {
      fireEvent.changeText(screen.getByTestId('select-search', hidden), text);
    };

    it('has no search field by default', async () => {
      await renderSelect();
      open();

      expect(screen.queryByTestId('select-search', hidden)).toBeNull();
    });

    it('keeps the options that contain the words', async () => {
      await renderSelect({searchable: true});
      open();
      search('jap');

      expect(option('jp')).toBeTruthy();
      expect(screen.queryByTestId('select-option-kr', hidden)).toBeNull();
    });

    it('says so when nothing matches, in the words it is given', async () => {
      await renderSelect({
        emptyText: 'No country by that name',
        searchPlaceholder: 'Search countries',
        searchable: true,
      });
      open();

      expect(
        screen.getByTestId('select-search', hidden).props.placeholder,
      ).toBe('Search countries');

      search('atlantis');

      expect(screen.getByTestId('select-empty', hidden).props.children).toBe(
        'No country by that name',
      );
    });

    it('starts every opening with an empty search', async () => {
      await renderSelect({searchable: true});
      open();
      search('jap');
      fireEvent.press(option('jp'));
      open();

      expect(screen.getByTestId('select-search', hidden).props.value).toBe('');
      expect(option('kr')).toBeTruthy();
    });
  });

  describe('confirmText', () => {
    const hidden = {includeHiddenElements: true};
    const confirm = (): ReturnType<typeof screen.getByTestId> =>
      screen.getByTestId('select-confirm', hidden);

    it('has no button without it', async () => {
      await renderSelect();
      open();

      expect(screen.queryByTestId('select-confirm', hidden)).toBeNull();
    });

    it('marks the pressed option and keeps the list open', async () => {
      const onValueChange = jest.fn();

      await renderSelect({
        confirmText: 'Apply',
        onValueChange,
        selectedValue: 'kr',
      });
      open();
      fireEvent.press(option('jp'));

      expect(onValueChange).not.toHaveBeenCalled();
      expect(option('jp').props.accessibilityState.checked).toBe(true);
      expect(option('kr').props.accessibilityState.checked).toBe(false);
      expect(screen.getByText('Apply', hidden)).toBeTruthy();
    });

    it('reports the marked option when the button is pressed', async () => {
      const onValueChange = jest.fn();

      await renderSelect({
        confirmText: 'Apply',
        onValueChange,
        selectedValue: 'kr',
      });
      open();
      fireEvent.press(option('jp'));
      fireEvent.press(confirm());

      expect(onValueChange).toHaveBeenCalledWith('jp');
      expect(screen.queryByTestId('select-option-jp', hidden)).toBeNull();
    });

    it('closes without a report when nothing else was marked', async () => {
      const onValueChange = jest.fn();

      await renderSelect({
        confirmText: 'Apply',
        onValueChange,
        selectedValue: 'kr',
      });
      open();
      fireEvent.press(confirm());

      expect(onValueChange).not.toHaveBeenCalled();
      expect(screen.queryByTestId('select-option-kr', hidden)).toBeNull();
    });

    it('closes without a report when nothing was ever chosen', async () => {
      const onValueChange = jest.fn();

      await renderSelect({confirmText: 'Apply', onValueChange});
      open();
      fireEvent.press(confirm());

      expect(onValueChange).not.toHaveBeenCalled();
    });

    it('drops the mark when the list is dismissed', async () => {
      const onValueChange = jest.fn();

      await renderSelect({
        confirmText: 'Apply',
        onValueChange,
        selectedValue: 'kr',
      });
      open();
      fireEvent.press(option('jp'));
      fireEvent.press(screen.getByTestId('select-sheet-backdrop', hidden));

      expect(onValueChange).not.toHaveBeenCalled();

      open();

      expect(option('kr').props.accessibilityState.checked).toBe(true);
      expect(option('jp').props.accessibilityState.checked).toBe(false);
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
