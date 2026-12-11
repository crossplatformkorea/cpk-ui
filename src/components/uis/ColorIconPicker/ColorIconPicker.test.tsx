import React, {type ReactElement} from 'react';
import {AccessibilityInfo, Platform, StyleSheet} from 'react-native';
import {act, fireEvent, render, screen} from '@testing-library/react-native';

import {createComponent} from '../../../../test/testUtils';
import {light} from '../../../utils/colors';
import {
  ColorIconPicker,
  type ColorIconPickerProps,
  type ColorIconPickerValue,
} from './ColorIconPicker';

const colors = [
  {value: 'red', color: '#D93B3B', accessibilityLabel: 'Red'},
  {value: 'yellow', color: '#F4CC3E', accessibilityLabel: 'Yellow'},
  {value: 'navy', color: '#1F2A44', accessibilityLabel: 'Navy'},
];

const icons = [
  {value: 'Coffee', label: 'Cafe', group: 'Spending'},
  {value: 'ShoppingCart', label: 'Groceries', group: 'Spending'},
  {value: 'Wallet', label: 'Salary', group: 'Income'},
  {value: 'House', label: 'Maintenance fee', group: 'Spending'},
  {value: 'gift', icon: 'Gift' as const, label: 'Gift'},
  {value: 'not-an-icon', label: '기타'},
];

type Value = ColorIconPickerValue<string, string>;

const Component = (
  props?: Partial<ColorIconPickerProps<string, string>>,
): ReactElement =>
  createComponent(
    <ColorIconPicker
      colors={colors}
      icons={icons}
      value={{color: 'red', icon: 'Coffee'}}
      {...props}
    />,
  );

const hidden = {includeHiddenElements: true};
const byId = (id: string): ReturnType<typeof screen.getByTestId> =>
  screen.getByTestId(`color-icon-picker-${id}`, hidden);
const styleOf = (id: string): Record<string, unknown> =>
  StyleSheet.flatten(byId(id).props.style);
describe('[ColorIconPicker] inline', () => {
  it('lists the swatches as radios in a named group', () => {
    render(Component());

    const group = byId('colors');

    expect(group.props).toMatchObject({
      accessibilityLabel: 'Color',
      role: 'radiogroup',
    });
    expect(byId('color-red').props).toMatchObject({
      accessibilityLabel: 'Red',
      accessibilityRole: 'radio',
      accessibilityState: {checked: true, disabled: false},
    });
    expect(byId('color-navy').props.accessibilityState).toEqual({
      checked: false,
      disabled: false,
    });
  });

  it('gives each swatch a 44 point target around a filled circle', () => {
    render(Component());

    expect(styleOf('color-red')).toMatchObject({height: 44, width: 44});
    expect(byId('color-red').findByProps({name: 'Check'})).toBeTruthy();
    expect(byId('color-navy').findAllByProps({name: 'Check'})).toHaveLength(0);
  });

  it('draws the check in the color that reads on the swatch', () => {
    render(Component({value: {color: 'yellow'}}));

    expect(byId('color-yellow').findByProps({name: 'Check'}).props.color).toBe(
      '#000000',
    );

    screen.rerender(Component({value: {color: 'navy'}}));

    expect(byId('color-navy').findByProps({name: 'Check'}).props.color).toBe(
      '#FFFFFF',
    );
  });

  it('reports the pressed color with the icon there is', () => {
    const onValueChange = jest.fn();

    render(Component({onValueChange}));
    fireEvent.press(byId('color-navy'));

    expect(onValueChange).toHaveBeenCalledWith({color: 'navy', icon: 'Coffee'});
  });

  it('reports the pressed icon with the color there is', () => {
    const onValueChange = jest.fn();

    render(Component({onValueChange}));
    fireEvent.press(byId('icon-Wallet'));

    expect(onValueChange).toHaveBeenCalledWith({color: 'red', icon: 'Wallet'});
  });

  it('reports from the latest value after it changed', () => {
    const onValueChange = jest.fn();

    render(Component({onValueChange}));
    screen.rerender(
      Component({onValueChange, value: {color: 'navy', icon: 'Coffee'}}),
    );
    fireEvent.press(byId('icon-Wallet'));

    expect(onValueChange).toHaveBeenCalledWith({color: 'navy', icon: 'Wallet'});
  });

  it('is pressed without `onValueChange`', () => {
    render(Component());

    expect(() => fireEvent.press(byId('icon-Wallet'))).not.toThrow();
  });

  it('shows nothing as a sheet without `visible`', () => {
    render(Component({presentation: 'modal'}));

    expect(screen.queryByTestId('color-icon-picker', hidden)).toBeNull();
  });

  it('draws the chosen icon on a circle of the chosen color', () => {
    render(Component());

    expect(byId('icon-Coffee').props.accessibilityState).toEqual({
      checked: true,
      disabled: false,
    });
    expect(styleOf('icon-Coffee-glyph')).toMatchObject({
      backgroundColor: '#D93B3B',
      borderRadius: 20,
      height: 40,
      width: 40,
    });
    expect(styleOf('icon-Wallet-glyph').backgroundColor).toBeUndefined();
    // The icon takes the color that reads on the circle.
    expect(byId('icon-Coffee').findByProps({name: 'Coffee'}).props.color).toBe(
      '#FFFFFF',
    );
    expect(byId('icon-Wallet').findByProps({name: 'Wallet'}).props.color).toBe(
      light.text.basic,
    );
    expect(StyleSheet.flatten(screen.getByText('Cafe').props.style).color).toBe(
      light.text.basic,
    );
    expect(
      StyleSheet.flatten(screen.getByText('Salary').props.style).color,
    ).toBe(light.text.label);
  });

  it('draws white on a color it cannot read', () => {
    render(
      Component({
        colors: [
          {value: 'brand', color: 'tomato', accessibilityLabel: 'Brand'},
        ],
        value: {color: 'brand', icon: 'Coffee'},
      }),
    );

    expect(byId('icon-Coffee').findByProps({name: 'Coffee'}).props.color).toBe(
      '#FFFFFF',
    );
  });

  it('draws a dark icon on a light color', () => {
    render(Component({value: {color: 'yellow', icon: 'Coffee'}}));

    expect(byId('icon-Coffee').findByProps({name: 'Coffee'}).props.color).toBe(
      '#000000',
    );
  });

  it('fills the circle with the primary color when no swatch is chosen', () => {
    render(Component({colors: undefined, value: {icon: 'Coffee'}}));

    expect(screen.queryByTestId('color-icon-picker-colors')).toBeNull();
    expect(styleOf('icon-Coffee-glyph').backgroundColor).toBe(
      light.role.primary,
    );
  });

  it('shows the press on a cell', () => {
    render(Component());

    expect(styleOf('icon-Wallet').backgroundColor).toBeUndefined();

    fireEvent(byId('icon-Wallet'), 'responderGrant', {
      nativeEvent: {pageX: 0, pageY: 0, timestamp: 0},
      persist: jest.fn(),
    });

    expect(styleOf('icon-Wallet').backgroundColor).toBe(light.role.underlay);
  });

  it('is a picker of colors only without `icons`', () => {
    render(Component({icons: undefined, searchable: true}));

    expect(screen.queryByTestId('color-icon-picker-icons')).toBeNull();
    expect(screen.queryByTestId('color-icon-picker-search')).toBeNull();
    expect(screen.getAllByRole('radio')).toHaveLength(3);
  });

  it('lists the icons under their groups, in order of first appearance', () => {
    render(Component());

    const labels = screen
      .getAllByRole('radio')
      .slice(3)
      .map((radio) => radio.props.accessibilityLabel);

    // Spending, then Income, then the icons without a group.
    expect(labels).toEqual([
      'Cafe',
      'Groceries',
      'Maintenance fee',
      'Salary',
      'Gift',
      '기타',
    ]);
    expect(screen.getByText('Spending')).toBeTruthy();
    expect(screen.getByText('Income')).toBeTruthy();
    expect(byId('icons').props).toMatchObject({
      accessibilityLabel: 'Icon',
      role: 'radiogroup',
    });
  });

  it('draws `icon`, else the value, else a question mark', () => {
    render(Component());

    expect(byId('icon-gift').findByProps({name: 'Gift'})).toBeTruthy();
    expect(byId('icon-Wallet').findByProps({name: 'Wallet'})).toBeTruthy();
    expect(
      byId('icon-not-an-icon').findByProps({name: 'Question'}),
    ).toBeTruthy();
  });

  it('keeps one word whole and lets several words take two lines', () => {
    render(Component());

    expect(screen.getByText('Groceries').props).toMatchObject({
      adjustsFontSizeToFit: true,
      maxFontSizeMultiplier: 1.25,
      minimumFontScale: 0.7,
      numberOfLines: 1,
    });
    expect(screen.getByText('Maintenance fee').props.numberOfLines).toBe(2);
    expect(
      screen.getByText('Maintenance fee').props.adjustsFontSizeToFit,
    ).toBeUndefined();
    // A script that may break anywhere.
    expect(screen.getByText('기타').props.numberOfLines).toBe(2);
  });

  describe('cells', () => {
    const layout = (width: number): void => {
      fireEvent(screen.getByTestId('color-icon-picker'), 'layout', {
        nativeEvent: {layout: {height: 600, width, x: 0, y: 0}},
      });
    };

    it('are 74 points wide until the picker is measured', () => {
      render(Component());

      expect(styleOf('icon-Coffee').width).toBe(74);
    });

    it('share the measured width in as many columns as fit', () => {
      render(Component());
      layout(342);

      // Four columns of 74 and three gaps of 8 fit in 342; they share it.
      expect(styleOf('icon-Coffee').width).toBe(79);

      layout(700);

      expect(styleOf('icon-Coffee').width).toBe(80);
    });

    it('keep one column in a picker narrower than a cell', () => {
      render(Component());
      layout(60);

      expect(styleOf('icon-Coffee').width).toBe(60);
    });

    it('take `styles.cell` and `styles.cellLabel`', () => {
      render(
        Component({
          styles: {cell: {minHeight: 90}, cellLabel: {letterSpacing: 1}},
        }),
      );

      expect(styleOf('icon-Coffee').minHeight).toBe(90);
      expect(
        StyleSheet.flatten(screen.getByText('Cafe').props.style).letterSpacing,
      ).toBe(1);
    });
  });

  describe('search', () => {
    const search = (text: string): void => {
      fireEvent.changeText(byId('search'), text);
    };

    it('has no field unless `searchable`', () => {
      render(Component());

      expect(screen.queryByTestId('color-icon-picker-search')).toBeNull();
    });

    it('keeps the icons whose label or value contains the words', () => {
      render(Component({searchable: true}));
      search(' SAL ');

      expect(screen.getAllByRole('radio').slice(3)).toHaveLength(1);
      expect(byId('icon-Wallet')).toBeTruthy();
      // A group with nothing left loses its heading.
      expect(screen.queryByText('Spending')).toBeNull();

      search('shopping');

      expect(byId('icon-ShoppingCart')).toBeTruthy();
    });

    it('says so when nothing matches, in the words it is given', () => {
      render(
        Component({
          emptyText: '아이콘이 없습니다',
          searchPlaceholder: '아이콘 검색',
          searchable: true,
        }),
      );

      expect(byId('search').props.placeholder).toBe('아이콘 검색');

      search('zzz');

      expect(byId('empty').props.children).toBe('아이콘이 없습니다');
      // The swatches stay.
      expect(screen.getAllByRole('radio')).toHaveLength(3);
    });

    it('has English defaults', () => {
      render(Component({searchable: true}));

      expect(byId('search').props.placeholder).toBe('Search icons');

      search('zzz');

      expect(byId('empty').props.children).toBe('No results');
    });
  });

  it('takes the names of its two groups from props', () => {
    render(Component({colorsLabel: '색상', iconsLabel: '아이콘'}));

    expect(byId('colors').props.accessibilityLabel).toBe('색상');
    expect(byId('icons').props.accessibilityLabel).toBe('아이콘');
  });

  it('dims and stops every press while disabled', () => {
    const onValueChange = jest.fn();

    render(Component({disabled: true, onValueChange, searchable: true}));
    fireEvent.press(byId('color-navy'));
    fireEvent.press(byId('icon-Wallet'));

    expect(onValueChange).not.toHaveBeenCalled();
    expect(
      StyleSheet.flatten(screen.getByTestId('color-icon-picker').props.style)
        .opacity,
    ).toBe(0.55);
    expect(screen.getByTestId('color-icon-picker')).toHaveProp(
      'aria-disabled',
      true,
    );
    expect(byId('color-navy').props.accessibilityState.disabled).toBe(true);
    expect(byId('icon-Wallet').props.accessibilityState.disabled).toBe(true);
    expect(byId('search').props.editable).toBe(false);
  });

  it('puts `style`, then `styles.container`, on the outer view', () => {
    render(
      Component({
        style: {marginTop: 4, paddingHorizontal: 24},
        styles: {container: {marginTop: 12}},
        testID: 'identity',
      }),
    );

    expect(
      StyleSheet.flatten(screen.getByTestId('identity').props.style),
    ).toMatchObject({marginTop: 12, paddingHorizontal: 24});
    expect(screen.getByTestId('identity-icon-Coffee')).toBeTruthy();
    expect(screen.getByTestId('identity-color-red')).toBeTruthy();
  });

  describe('on the web', () => {
    const os = Platform.OS;

    beforeEach(() => {
      Platform.OS = 'web';
    });

    afterEach(() => {
      Platform.OS = os;
    });

    it('lets a long word take two lines, where text cannot shrink', () => {
      render(Component());

      expect(screen.getByText('Groceries').props.numberOfLines).toBe(2);
      expect(
        screen.getByText('Groceries').props.adjustsFontSizeToFit,
      ).toBeUndefined();
    });

    it('chooses a swatch and an icon with Space', () => {
      const onValueChange = jest.fn();
      const preventDefault = jest.fn();

      render(Component({onValueChange}));
      byId('color-navy').props.onKeyDown({key: ' ', preventDefault});
      byId('icon-Wallet').props.onKeyDown({key: ' ', preventDefault});

      expect(onValueChange.mock.calls).toEqual([
        [{color: 'navy', icon: 'Coffee'}],
        [{color: 'red', icon: 'Wallet'}],
      ]);
    });
  });
});

describe('[ColorIconPicker] modal', () => {
  beforeEach(() => {
    // Reduced motion makes the sheet open and close without timers.
    jest
      .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
      .mockResolvedValue(true);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  const renderSheet = async (
    props?: Partial<ColorIconPickerProps<string, string>>,
  ): Promise<{onValueChange: jest.Mock; onDismiss: jest.Mock}> => {
    const onValueChange = jest.fn<void, [Value]>();
    const onDismiss = jest.fn();

    render(
      Component({
        onDismiss,
        onValueChange,
        presentation: 'modal',
        title: 'Category icon',
        visible: true,
        ...props,
      }),
    );
    await act(async () => {});

    return {onDismiss, onValueChange};
  };

  it('renders nothing while it is not visible', async () => {
    await renderSheet({visible: false});

    expect(screen.queryByTestId('color-icon-picker', hidden)).toBeNull();
  });

  it('opens in a sheet named by its title, with two buttons', async () => {
    await renderSheet();

    expect(byId('sheet-sheet').props.accessibilityLabel).toBe('Category icon');
    expect(screen.getByText('Category icon', hidden)).toBeTruthy();
    expect(screen.getByText('Apply', hidden)).toBeTruthy();
    expect(screen.getByText('Cancel', hidden)).toBeTruthy();
    expect(byId('icon-Coffee').props.accessibilityState.checked).toBe(true);
  });

  it('changes a draft on each press and reports nothing', async () => {
    const {onValueChange, onDismiss} = await renderSheet();

    fireEvent.press(byId('color-navy'));
    fireEvent.press(byId('icon-Wallet'));

    expect(onValueChange).not.toHaveBeenCalled();
    expect(onDismiss).not.toHaveBeenCalled();
    expect(byId('color-navy').props.accessibilityState.checked).toBe(true);
    expect(byId('icon-Wallet').props.accessibilityState.checked).toBe(true);
    expect(styleOf('icon-Wallet-glyph').backgroundColor).toBe('#1F2A44');
  });

  it('reports the draft once and asks to close on Apply', async () => {
    const {onValueChange, onDismiss} = await renderSheet();

    fireEvent.press(byId('color-navy'));
    fireEvent.press(byId('icon-Wallet'));
    fireEvent.press(byId('apply'));

    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenCalledWith({color: 'navy', icon: 'Wallet'});
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('drops the draft on Cancel', async () => {
    const {onValueChange, onDismiss} = await renderSheet();

    fireEvent.press(byId('icon-Wallet'));
    fireEvent.press(byId('cancel'));

    expect(onValueChange).not.toHaveBeenCalled();
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('drops the draft on a press outside the sheet', async () => {
    const {onValueChange, onDismiss} = await renderSheet();

    fireEvent.press(byId('icon-Wallet'));
    fireEvent.press(byId('sheet-backdrop'));

    expect(onValueChange).not.toHaveBeenCalled();
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('starts every opening from the value there is', async () => {
    const {onValueChange, onDismiss} = await renderSheet();
    const props = {
      onDismiss,
      onValueChange,
      presentation: 'modal' as const,
      title: 'Category icon',
    };

    fireEvent.press(byId('icon-Wallet'));
    screen.rerender(Component({...props, visible: false}));
    await act(async () => {});
    screen.rerender(Component({...props, visible: true}));
    await act(async () => {});

    expect(byId('icon-Coffee').props.accessibilityState.checked).toBe(true);
    expect(byId('icon-Wallet').props.accessibilityState.checked).toBe(false);
  });

  it('takes the texts of its buttons from props', async () => {
    await renderSheet({applyText: '적용', cancelText: '취소'});

    expect(screen.getByText('적용', hidden)).toBeTruthy();
    expect(screen.getByText('취소', hidden)).toBeTruthy();
  });

  it('applies and cancels without `onDismiss` and `onValueChange`', async () => {
    await renderSheet({onDismiss: undefined, onValueChange: undefined});

    expect(() => {
      fireEvent.press(byId('apply'));
      fireEvent.press(byId('cancel'));
    }).not.toThrow();
  });

  it('has no title without one', async () => {
    await renderSheet({title: undefined});

    expect(screen.queryByText('Category icon', hidden)).toBeNull();
    expect(byId('sheet-sheet').props.accessibilityLabel).toBeUndefined();
  });
});
