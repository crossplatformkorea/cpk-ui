import React, {type ReactElement} from 'react';
import {Platform, StyleSheet} from 'react-native';
import {fireEvent, render, screen} from '@testing-library/react-native';

import {createComponent} from '../../../../test/testUtils';
import {light} from '../../../utils/colors';
import {OptionList, type OptionListProps} from './OptionList';

const values = [
  {value: 'krw', text: 'Korean won'},
  {value: 'jpy', text: 'Japanese yen'},
  {value: 'usd', text: 'US dollar'},
  {value: 'xau', text: 'Gold', disabled: true},
];

const Component = (props?: Partial<OptionListProps<string>>): ReactElement =>
  createComponent(<OptionList values={values} {...props} />);

const option = (value: string): ReturnType<typeof screen.getByTestId> =>
  screen.getByTestId(`option-list-option-${value}`);

const rowStyle = (value: string): Record<string, unknown> =>
  StyleSheet.flatten(option(value).props.style);

describe('[OptionList]', () => {
  it('lists every option as a radio and checks the selected one', () => {
    render(Component({accessibilityLabel: 'Currency', selectedValue: 'jpy'}));

    const radios = screen.getAllByRole('radio');

    expect(radios).toHaveLength(4);
    expect(option('jpy').props.accessibilityState).toEqual({
      checked: true,
      disabled: false,
    });
    expect(option('krw').props.accessibilityState).toEqual({
      checked: false,
      disabled: false,
    });
    expect(option('jpy').props.accessibilityLabel).toBe('Japanese yen');
    expect(screen.getByLabelText('Currency').props.role).toBe('radiogroup');
  });

  it('reports the pressed option, including the selected one', () => {
    const onValueChange = jest.fn();

    render(Component({onValueChange, selectedValue: 'jpy'}));
    fireEvent.press(option('usd'));
    fireEvent.press(option('jpy'));

    expect(onValueChange.mock.calls).toEqual([['usd'], ['jpy']]);
  });

  it('does not report a disabled option, and dims it', () => {
    const onValueChange = jest.fn();

    render(Component({onValueChange}));
    fireEvent.press(option('xau'));

    expect(onValueChange).not.toHaveBeenCalled();
    expect(option('xau').props.accessibilityState).toEqual({
      checked: false,
      disabled: true,
    });
    expect(StyleSheet.flatten(screen.getByText('Gold').props.style).color).toBe(
      light.text.disabled,
    );
  });

  it('is pressed without `onValueChange`', () => {
    render(Component());

    expect(() => fireEvent.press(option('usd'))).not.toThrow();
  });

  it('shows no search field unless `searchable`', () => {
    render(Component());

    expect(screen.queryByTestId('option-list-search')).toBeNull();
  });

  describe('search', () => {
    const search = (text: string): void => {
      fireEvent.changeText(screen.getByTestId('option-list-search'), text);
    };

    it('keeps the options whose text contains the words, whatever the case', () => {
      render(Component({searchable: true}));
      search('  YEN ');

      expect(screen.getAllByRole('radio')).toHaveLength(1);
      expect(option('jpy')).toBeTruthy();
    });

    it('matches the value as well as the text', () => {
      render(Component({searchable: true}));
      search('usd');

      expect(screen.getAllByRole('radio')).toHaveLength(1);
      expect(option('usd')).toBeTruthy();
    });

    it('shows every option again once the field is cleared', () => {
      render(Component({searchable: true}));
      search('yen');
      search('');

      expect(screen.getAllByRole('radio')).toHaveLength(4);
    });

    it('says so when nothing matches', () => {
      render(Component({searchable: true}));
      search('peso');

      expect(screen.queryAllByRole('radio')).toHaveLength(0);
      expect(screen.getByTestId('option-list-empty').props.children).toBe(
        'No results',
      );
    });

    it('takes its placeholder, its name and the empty text from props', () => {
      render(
        Component({
          emptyText: '결과 없음',
          searchPlaceholder: '통화 검색',
          searchable: true,
        }),
      );

      const field = screen.getByTestId('option-list-search');

      expect(field.props.placeholder).toBe('통화 검색');
      expect(screen.getByLabelText('통화 검색')).toBeTruthy();

      search('peso');

      expect(screen.getByText('결과 없음')).toBeTruthy();
    });

    it('still chooses with the keyboard open', () => {
      const onValueChange = jest.fn();

      render(Component({onValueChange, searchable: true}));
      search('won');
      fireEvent.press(option('krw'));

      expect(onValueChange).toHaveBeenCalledWith('krw');
    });
  });

  it('shows the empty text for an empty list', () => {
    render(Component({emptyText: 'Nothing to choose', values: []}));

    expect(screen.getByText('Nothing to choose')).toBeTruthy();
  });

  describe('indicator', () => {
    it('shows a check on the chosen row only by default', () => {
      render(Component({selectedValue: 'jpy'}));

      expect(screen.queryByTestId('option-list-option-jpy-radio')).toBeNull();
      expect(screen.queryByTestId('option-list-option-krw-radio')).toBeNull();
    });

    it('shows a circle on every row with `radio`, filled on the chosen one', () => {
      render(Component({indicator: 'radio', selectedValue: 'jpy'}));

      const chosen = screen.getByTestId('option-list-option-jpy-radio');
      const other = screen.getByTestId('option-list-option-krw-radio');
      const disabled = screen.getByTestId('option-list-option-xau-radio');

      expect(StyleSheet.flatten(chosen.props.style).borderColor).toBe(
        light.role.primary,
      );
      expect(chosen.children).toHaveLength(1);
      expect(StyleSheet.flatten(other.props.style).borderColor).toBe(
        light.text.placeholder,
      );
      expect(other.children).toHaveLength(0);
      expect(StyleSheet.flatten(disabled.props.style).borderColor).toBe(
        light.text.disabled,
      );
    });
  });

  describe('rows', () => {
    it('are at least 48 points tall and show the press', () => {
      render(Component());

      expect(rowStyle('krw')).toMatchObject({borderRadius: 8, minHeight: 48});
      expect(rowStyle('krw').backgroundColor).toBeUndefined();

      fireEvent(option('krw'), 'responderGrant', {
        nativeEvent: {pageX: 0, pageY: 0, timestamp: 0},
        persist: jest.fn(),
      });

      expect(rowStyle('krw').backgroundColor).toBe(light.role.underlay);
    });

    it('take a hairline from edge to edge with `divided`', () => {
      render(Component({divided: true}));

      expect(rowStyle('krw')).toMatchObject({
        borderBottomColor: light.role.border,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderRadius: 0,
      });
    });

    it('take `styles.option` and `styles.optionText`', () => {
      render(
        Component({
          styles: {
            option: {minHeight: 56, paddingHorizontal: 24},
            optionText: {fontSize: 18},
          },
        }),
      );

      expect(rowStyle('krw')).toMatchObject({
        minHeight: 56,
        paddingHorizontal: 24,
      });
      expect(
        StyleSheet.flatten(screen.getByText('Korean won').props.style),
      ).toMatchObject({fontSize: 18});
    });
  });

  describe('scrollEnabled={false}', () => {
    it('mounts every row in a plain radio group', () => {
      const onValueChange = jest.fn();

      render(
        Component({
          accessibilityLabel: 'Currency',
          onValueChange,
          scrollEnabled: false,
          selectedValue: 'jpy',
        }),
      );

      const group = screen.getByLabelText('Currency');

      expect(group.props.role).toBe('radiogroup');
      // A list of its own would have the props of one.
      expect(group.props.data).toBeUndefined();
      expect(screen.getAllByRole('radio')).toHaveLength(4);
      expect(option('jpy').props.accessibilityState.checked).toBe(true);

      fireEvent.press(option('usd'));

      expect(onValueChange).toHaveBeenCalledWith('usd');
    });

    it('filters and shows the empty text like the scrolling list', () => {
      render(Component({scrollEnabled: false, searchable: true}));
      fireEvent.changeText(screen.getByTestId('option-list-search'), 'yen');

      expect(screen.getAllByRole('radio')).toHaveLength(1);

      fireEvent.changeText(screen.getByTestId('option-list-search'), 'peso');

      expect(screen.queryAllByRole('radio')).toHaveLength(0);
      expect(screen.getByText('No results')).toBeTruthy();
    });
  });

  it('puts `style`, then `styles.container`, on the outer view', () => {
    render(
      Component({
        style: {flex: 1, marginTop: 4},
        styles: {container: {marginTop: 12}},
        testID: 'currency',
      }),
    );

    expect(
      StyleSheet.flatten(screen.getByTestId('currency').props.style),
    ).toMatchObject({flex: 1, marginTop: 12});
    expect(screen.getByTestId('currency-option-krw')).toBeTruthy();
  });

  describe('on the web', () => {
    const os = Platform.OS;

    beforeEach(() => {
      Platform.OS = 'web';
    });

    afterEach(() => {
      Platform.OS = os;
    });

    it('chooses an option with Space', () => {
      const onValueChange = jest.fn();
      const preventDefault = jest.fn();

      render(Component({onValueChange}));
      option('usd').props.onKeyDown({key: ' ', preventDefault});
      option('usd').props.onKeyDown({key: 'a', preventDefault});

      expect(onValueChange.mock.calls).toEqual([['usd']]);
      expect(preventDefault).toHaveBeenCalledTimes(1);
    });

    it('gives a disabled option no key handler', () => {
      render(Component());

      expect(option('xau').props.onKeyDown).toBeUndefined();
    });
  });
});
