import React from 'react';
import {StyleSheet} from 'react-native';
import {fireEvent, render, screen} from '@testing-library/react-native';

import {createComponent} from '../../../../test/testUtils';
import {dark, light} from '../../../utils/colors';
import {SegmentedControl, type SegmentedControlProps} from './SegmentedControl';

const values = [
  {value: 'all', text: 'All'},
  {value: 'expense', text: 'Expense'},
  {value: 'income', text: 'Income'},
];

const show = (
  props: Partial<SegmentedControlProps<string>> = {},
  themeType?: 'light' | 'dark',
): void => {
  render(
    createComponent(
      <SegmentedControl
        selectedValue="expense"
        testID="filter"
        values={values}
        variant="capsule"
        {...props}
      />,
      themeType,
    ),
  );
};

const styleOf = (testID: string): Record<string, unknown> =>
  StyleSheet.flatten(screen.getByTestId(testID).props.style);

// The track is the only child of the outer view.
const trackStyle = (): Record<string, unknown> => {
  const [track] = screen.getByTestId('filter').children;

  if (typeof track === 'string') throw new Error('The track is a view');

  return StyleSheet.flatten(track.props.style);
};

const textStyle = (label: string): Record<string, unknown> =>
  StyleSheet.flatten(screen.getByText(label).props.style);

describe('[SegmentedControl] capsule', () => {
  it('draws a 44 point track with a 36 point capsule in each segment', () => {
    show();

    expect(trackStyle()).toMatchObject({
      backgroundColor: light.bg.paper,
      borderRadius: 22,
      flexDirection: 'row',
      height: 44,
    });
    expect(styleOf('segment-0')).toMatchObject({flex: 1, minHeight: 44});
    expect(styleOf('segment-capsule-0')).toMatchObject({
      alignSelf: 'stretch',
      borderRadius: 18,
      height: 36,
    });
  });

  it('fills the capsule of the selected segment only', () => {
    show();

    expect(styleOf('segment-capsule-1').backgroundColor).toBe(
      light.button.primary.bg,
    );
    expect(styleOf('segment-capsule-0').backgroundColor).toBeUndefined();
    // The pressable itself stays clear, so that the capsule is what is seen.
    expect(styleOf('segment-1').backgroundColor).toBeUndefined();
    expect(styleOf('segment-1').borderRightWidth).toBeUndefined();
  });

  it('colors the labels from the theme', () => {
    show({}, 'dark');

    expect(textStyle('Expense').color).toBe(dark.button.primary.text);
    expect(textStyle('All').color).toBe(dark.text.label);
  });

  it('takes the track, the fill and both text colors from `colors`', () => {
    show({
      colors: {
        selected: '#0A7B62',
        selectedText: '#FFFFFF',
        text: '#334155',
        track: '#E2E8F0',
      },
    });

    expect(trackStyle().backgroundColor).toBe('#E2E8F0');
    expect(styleOf('segment-capsule-1').backgroundColor).toBe('#0A7B62');
    expect(textStyle('Expense').color).toBe('#FFFFFF');
    expect(textStyle('All').color).toBe('#334155');
  });

  it.each([
    ['small', 36, 28],
    ['medium', 44, 36],
    ['large', 52, 44],
    [40, 40, 32],
  ] as const)('is %s: a %i point track, a %i point capsule', (size, t, c) => {
    show({size});

    expect(trackStyle().height).toBe(t);
    expect(trackStyle().borderRadius).toBe(t / 2);
    expect(styleOf('segment-capsule-0').height).toBe(c);
  });

  it('rounds the capsule to follow a `borderRadius` on the track', () => {
    show({borderRadius: 12});

    expect(trackStyle().borderRadius).toBe(12);
    expect(styleOf('segment-capsule-0').borderRadius).toBe(8);
  });

  it('stops its labels growing at 125% of the text size', () => {
    show();

    expect(screen.getByText('All').props.maxFontSizeMultiplier).toBe(1.25);
    expect(screen.getByText('All').props.numberOfLines).toBe(1);
  });

  it('takes another limit from `maxFontSizeMultiplier`', () => {
    show({maxFontSizeMultiplier: 1.5});

    expect(screen.getByText('All').props.maxFontSizeMultiplier).toBe(1.5);
  });

  it('applies `styles.segment` and `styles.selectedSegment` to the capsule', () => {
    show({
      styles: {
        segment: {paddingHorizontal: 10},
        selectedSegment: {borderWidth: 1},
      },
    });

    expect(styleOf('segment-capsule-0')).toMatchObject({paddingHorizontal: 10});
    expect(styleOf('segment-capsule-0').borderWidth).toBeUndefined();
    expect(styleOf('segment-capsule-1')).toMatchObject({
      borderWidth: 1,
      paddingHorizontal: 10,
    });
  });

  it('reports the pressed value, and nothing while disabled', () => {
    const onValueChange = jest.fn();

    show({onValueChange});
    fireEvent.press(screen.getByTestId('segment-2'));

    expect(onValueChange).toHaveBeenCalledWith('income');
  });

  it('does not report a press while disabled', () => {
    const onValueChange = jest.fn();

    show({disabled: true, onValueChange});
    fireEvent.press(screen.getByTestId('segment-2'));

    expect(onValueChange).not.toHaveBeenCalled();
  });
});

describe('[SegmentedControl] outlined', () => {
  it('has no limit on the text size and no capsule', () => {
    show({variant: 'outlined'});

    expect(screen.getByText('All').props.maxFontSizeMultiplier).toBeUndefined();
    expect(screen.queryByTestId('segment-capsule-0')).toBeNull();
    expect(styleOf('segment-1').backgroundColor).toBe(light.button.primary.bg);
  });

  it('takes its colors from `colors` too', () => {
    show({
      colors: {selected: '#0A7B62', selectedText: '#FFFFFF', track: '#FFF'},
      variant: 'outlined',
    });

    expect(trackStyle().backgroundColor).toBe('#FFF');
    expect(styleOf('segment-1').backgroundColor).toBe('#0A7B62');
    expect(textStyle('Expense').color).toBe('#FFFFFF');
  });
});

describe('[SegmentedControl] role', () => {
  it('is a tab list of tabs with `role="tablist"`', () => {
    show({accessibilityLabel: 'Entry type', role: 'tablist'});

    const list = screen.getByTestId('filter');
    const tabs = screen.getAllByRole('tab');

    expect(list.props.role).toBe('tablist');
    expect(list.props.accessibilityLabel).toBe('Entry type');
    expect(tabs).toHaveLength(3);
    expect(tabs[1].props.accessibilityState).toMatchObject({selected: true});
    expect(tabs[0].props.accessibilityState).toMatchObject({selected: false});
    expect(screen.queryAllByRole('button')).toHaveLength(0);
  });

  it('is a tab list without a label as well', () => {
    show({role: 'tablist'});

    expect(screen.getByTestId('filter').props.role).toBe('tablist');
    expect(
      screen.getByTestId('filter').props.accessibilityLabel,
    ).toBeUndefined();
  });

  it('keeps buttons by default, in either variant', () => {
    show();

    expect(screen.getAllByRole('button')).toHaveLength(3);
    expect(screen.queryAllByRole('tab')).toHaveLength(0);
    expect(screen.getByTestId('filter').props.role).toBeUndefined();
  });
});
