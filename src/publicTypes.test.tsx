import {createRef, type ComponentProps, type ComponentRef} from 'react';
import type {Text} from 'react-native';
import {render} from '@testing-library/react-native';

import {createComponent} from '../test/testUtils';

import {
  type Button,
  type CustomPressable,
  type ErrorBoundary,
  Hr,
  RadioGroup,
  SegmentedControl,
  Select,
  type SwitchToggle,
  Tabs,
  Typography,
  type ButtonProps,
  type CpkProviderProps,
  type CustomPressableProps,
  type ErrorBoundaryProps,
  type HrProps,
  type RadioGroupProps,
  type SegmentedControlProps,
  type SelectProps,
  type SwitchToggleProps,
  type TabsProps,
  type TypographyProps,
  type TypographyWeight,
} from '.';

/** True only when the two types are the same type. */
type Same<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
    ? true
    : false;

/** Compiles only when its type argument is `true`. */
function assert<T extends true>(_proof?: T): void {}

type Fruit = 'apple' | 'pear';
type ThemeConfig = NonNullable<CpkProviderProps['themeConfig']>;
type CustomTheme = NonNullable<ThemeConfig['customTheme']>;

// These are checked by the compiler, in `bun run tsc`. The test below only
// keeps the file in the suite, so a failure names it.
describe('public types', () => {
  it('exports the props of a component under <Name>Props', () => {
    assert<Same<ButtonProps, ComponentProps<typeof Button>>>();
    assert<
      Same<CustomPressableProps, ComponentProps<typeof CustomPressable>>
    >();
    assert<Same<ErrorBoundaryProps, ComponentProps<typeof ErrorBoundary>>>();
    assert<Same<SwitchToggleProps, ComponentProps<typeof SwitchToggle>>>();
    assert<Same<TypographyProps, ComponentProps<typeof Typography.Body1>>>();

    // `Hr` is a styled view: it takes every prop of a view.
    const hr: HrProps = {testID: 'divider'};

    expect(<Hr {...hr} />).toBeTruthy();
  });

  it('takes a weight on a Typography component', () => {
    const weight: TypographyProps['$fontWeight'] = 'bold';

    assert<
      Same<NonNullable<TypographyProps['$fontWeight']>, TypographyWeight>
    >();
    expect(
      <Typography.Body1 $fontWeight={weight}>Body</Typography.Body1>,
    ).toBeTruthy();
    expect(
      // @ts-expect-error 'heavy' is not a weight.
      <Typography.Body1 $fontWeight="heavy">Body</Typography.Body1>,
    ).toBeTruthy();
  });

  it('takes a ref on a Typography component, as Text does', () => {
    const text = createRef<ComponentRef<typeof Text>>();

    render(
      createComponent(<Typography.Body1 ref={text}>Body</Typography.Body1>),
    );

    expect(text.current).not.toBeNull();
  });

  it('keeps the value type of a generic component', () => {
    type Choose = (value: Fruit) => void;

    assert<Same<NonNullable<SelectProps<Fruit>['onValueChange']>, Choose>>();
    assert<Same<NonNullable<TabsProps<Fruit>['onValueChange']>, Choose>>();
    assert<
      Same<NonNullable<SegmentedControlProps<Fruit>['onValueChange']>, Choose>
    >();
    assert<Same<NonNullable<RadioGroupProps<Fruit>['selectValue']>, Choose>>();

    const chosen: Fruit[] = [];
    const choose: Choose = (value) => chosen.push(value);

    // The value type is inferred from the options, not widened to string.
    expect(
      <>
        <Select
          onValueChange={choose}
          values={[{value: 'apple' as const, text: 'Apple'}]}
        />
        <Tabs<Fruit>
          onValueChange={choose}
          selectedValue="pear"
          values={[{value: 'pear', text: 'Pear'}]}
        />
        <SegmentedControl<Fruit>
          onValueChange={choose}
          selectedValue="pear"
          values={[{value: 'pear', text: 'Pear'}]}
        />
        <RadioGroup<Fruit>
          data={['apple', 'pear']}
          selectValue={choose}
          selectedValue="apple"
        />
      </>,
    ).toBeTruthy();
  });

  it('rejects a value that is not one of the options', () => {
    expect(
      <Tabs<Fruit>
        // @ts-expect-error 'plum' is not a Fruit.
        selectedValue="plum"
        values={[{value: 'pear', text: 'Pear'}]}
      />,
    ).toBeTruthy();
  });

  it('checks the tokens of a custom theme', () => {
    const theme: CustomTheme = {
      light: {
        role: {primary: '#2563EB'},
        button: {primary: {bg: '#2563EB'}},
      },
    };

    const mistyped: CustomTheme = {
      // @ts-expect-error `rol` is not a group of tokens.
      light: {rol: {primary: '#2563EB'}},
    };

    const unknownToken: CustomTheme = {
      // @ts-expect-error `brand` is not a role.
      dark: {role: {brand: '#2563EB'}},
    };

    expect([theme, mistyped, unknownToken]).toHaveLength(3);
  });
});
