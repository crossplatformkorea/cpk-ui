# Customizing a component

There are four ways to change how a component looks, from the narrowest to the
widest, and one for how a screen is laid out. Use the narrowest one that does the job.

| To change                                                        | Use                                     |
| ---------------------------------------------------------------- | --------------------------------------- |
| The place of one component on a screen: margin, width, alignment | `style`                                 |
| One part of one component: its text, its container, its icon     | `styles`                                |
| What a part contains                                             | An element or a render prop             |
| A color everywhere it is used                                    | The theme                               |
| A layout by the size of the window                               | The [responsive flags](./responsive.md) |

## `style`: the outer view

Every component takes `style` for its outer view. Use it for layout, as you
would on a `View`.

```tsx
<Button text="Continue" style={{alignSelf: 'stretch', marginTop: 24}} />
```

## `styles`: one part

A component made of several parts takes `styles`, an object with one key per
part. The props table on each component page lists the parts.

```tsx
<Button
  text="Continue"
  styles={{
    container: {paddingVertical: 14},
    text: {letterSpacing: 0.2},
  }}
/>
```

```tsx
<Select
  label="Country"
  values={countries}
  styles={{
    label: {textTransform: 'uppercase'},
    option: {minHeight: 56},
  }}
/>
```

A component does not take one prop per style attribute. There is no
`textColor` or `labelSize`: the part's style carries all of them.

## Elements and render props

Where a part can hold something other than text, the component takes an
element for it:

```tsx
<Button
  text="Add to cart"
  startElement={<Icon name="ShoppingCart" size={18} />}
/>
```

Where the part depends on the component's state, it takes a function:

```tsx
alertDialog.open({
  title: 'Rename',
  renderBody: ({close}) => <RenameForm onDone={close} />,
});
```

## The theme

A color that should change everywhere belongs in the theme. Pass only the
tokens you change, for either scheme:

```tsx
<CpkProvider
  themeConfig={{
    customTheme: {
      light: {button: {primary: {bg: '#2563EB', text: '#FFFFFF'}}},
      dark: {button: {primary: {bg: '#60A5FA', text: '#0B1220'}}},
    },
  }}
>
```

Every `primary` button, checkbox, tab and slider now uses that color. The
tokens and their defaults are in [theming](./theming.md).

## Your own components

Read the same tokens to build something the library does not have, so it
follows the theme and the light and dark switch with the rest:

```tsx
import {useCPK} from 'cpk-ui';

function Banner({children}: {children: string}) {
  const {theme} = useCPK();

  return (
    <View style={{backgroundColor: theme.bg.paper, padding: 16}}>
      <Typography.Body2 style={{color: theme.text.basic}}>
        {children}
      </Typography.Body2>
    </View>
  );
}
```

For a control of your own, the helpers the built-in controls use are exported:
`getButtonAccessibilityProps`, `getCheckboxAccessibilityProps`,
`getRadioAccessibilityProps`, `getSwitchAccessibilityProps`,
`getTextInputAccessibilityProps` and `getExpandableAccessibilityProps` return
the role, label and state props for a pressable of that kind.
