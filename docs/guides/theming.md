# Theming

cpk-ui ships a light and a dark theme. `CpkProvider` picks one from the system
setting, every component reads its colors from it, and you can change any
token for either theme.

## Use the theme

```tsx
import {useCPK} from 'cpk-ui';

function Screen() {
  const {theme, themeType, changeThemeType} = useCPK();

  return (
    <View style={{backgroundColor: theme.bg.basic}}>
      <Typography.Body2 style={{color: theme.text.label}}>
        {themeType}
      </Typography.Body2>
      <Button text="Switch theme" onPress={() => changeThemeType()} />
    </View>
  );
}
```

`changeThemeType()` toggles; `changeThemeType('dark')` sets one. To start in a
fixed theme, pass `themeConfig={{initialThemeType: 'dark'}}` to `CpkProvider`.

In kstyled templates the same tokens arrive as `theme`:

```tsx
const Panel = styled.View`
  background-color: ${({theme}) => theme.bg.paper};
`;
```

## Change the tokens

Pass only what you change. Everything else keeps its default.

```tsx
<CpkProvider
  themeConfig={{
    customTheme: {
      light: {
        role: {primary: '#2563EB'},
        button: {primary: {bg: '#2563EB', text: '#FFFFFF'}},
      },
      dark: {
        role: {primary: '#60A5FA'},
        button: {primary: {bg: '#60A5FA', text: '#0B1220'}},
      },
    },
  }}
>
```

## Color tokens

Light and dark values are listed as `light / dark`.

### `bg`: surfaces

| Token         | Default               | Use                                    |
| ------------- | --------------------- | -------------------------------------- |
| `bg.basic`    | `#FFFFFF` / `#242424` | The page, sheets, menus                |
| `bg.paper`    | `#EDEDED` / `#1E1D1D` | Raised or grouped surfaces, like cards |
| `bg.disabled` | `#BEBEBE` / `#474747` | Disabled fills and borders             |

### `text`

| Token              | Default               | Use                                    |
| ------------------ | --------------------- | -------------------------------------- |
| `text.basic`       | `#000000` / `#FFFFFF` | Body text                              |
| `text.label`       | `#4D4D4D` / `#BEBEBE` | Field labels, secondary text           |
| `text.placeholder` | `#767676` / `#909090` | Placeholders, unselected tabs          |
| `text.disabled`    | `#BEBEBE` / `#6D6D6D` | Disabled text                          |
| `text.validation`  | `#DA0000` / `#FF4343` | Error messages                         |
| `text.contrast`    | `#FFFFFF` / `#000000` | Text on a surface of the opposite tone |

### `role`: meaning

| Token                   | Default                                             | Use                           |
| ----------------------- | --------------------------------------------------- | ----------------------------- |
| `role.primary`          | `#1B1B1B` / `#FFFFFF`                               | The main action and selection |
| `role.secondary`        | `#3374D6` / `#3D8BFF`                               | A second emphasis             |
| `role.success`          | `#128845` / `#2FFA86`                               | Done, positive                |
| `role.warning`          | `#927201` / `#F4CC3E`                               | Needs attention               |
| `role.danger`           | `#D93B3B` / `#FF4343`                               | Destructive, error            |
| `role.info`             | `#2C73DD` / `#2998FF`                               | Neutral information           |
| `role.accent`           | `#6BF3C5` / `#4AE3AD`                               | Decorative highlight          |
| `role.link`             | `#9B4DE8` / `#AF68F5`                               | Links                         |
| `role.border`           | `#CCCCCC` / `#363636`                               | Lines and outlines            |
| `role.underlay`         | `rgba(0, 0, 0, 0.16)` / `rgba(255, 255, 255, 0.16)` | Pressed states, tracks        |
| `role.underlayContrast` | `rgba(0, 0, 0, 0.8)` / `rgba(255, 255, 255, 0.8)`   | Strong overlays               |

### `button`: fills with their text color

Each has a `bg` and the `text` color that goes on it. `Button`, `Badge`,
`Chip`, `Tabs`, `Slider` and `ProgressBar` take these names as their `color`
prop.

| Token              | `bg`                  | `text`                |
| ------------------ | --------------------- | --------------------- |
| `button.primary`   | `#1B1B1B` / `#FFFFFF` | `#FFFFFF` / `#000000` |
| `button.secondary` | `#3374D6` / `#3D8BFF` | `#FFFFFF` / `#000000` |
| `button.success`   | `#1CD66C` / `#2FFA86` | `#000000` / `#000000` |
| `button.danger`    | `#D93B3B` / `#FF4343` | `#FFFFFF` / `#000000` |
| `button.warning`   | `#E2B101` / `#F4CC3E` | `#000000` / `#000000` |
| `button.info`      | `#2C73DD` / `#2998FF` | `#FFFFFF` / `#000000` |
| `button.light`     | `#E8E8E8` / `#313131` | `#232323` / `#FFFFFF` |
| `button.disabled`  | `#EDEDED` / `#292929` | `#BEBEBE` / `#474747` |

Every default pair meets the 4.5:1 contrast of WCAG AA: each `text` and
`role` color on `bg.basic` of its theme, and each button `text` on its `bg`.
Two tokens are exempt by design: `text.disabled`, for controls that are
inactive, and `role.accent`, a decorative fill that is not meant for text. The
accessibility audit checks every story in both themes, so a change that breaks
a pair fails CI.

On `bg.paper` the light role colors are a little under 4.5:1 (3.9:1). Put
colored text on `bg.basic`, or darken the token for your app.

### A fill and its color on the page

A `button` fill is made to sit under its own text. Where the same color name
is drawn on the page instead (the text and border of an outlined `Button` or
`Badge`, a text `Button`, the selected tab of `Tabs`), the fill is used as
long as it can be made out against `bg.basic` (3:1). The light theme's success
green and warning yellow cannot: they are vivid fills with black text, so on
the page the `role` color of the same name stands in.

|                                   | Light success | Light warning |
| --------------------------------- | ------------- | ------------- |
| Filled (`button.*.bg`, with text) | `#1CD66C`     | `#E2B101`     |
| On the page (`role.*`)            | `#128845`     | `#927201`     |

`Slider`, `ProgressBar` and the outline of a `Checkbox` follow the same rule:
they have no text of their own to carry a pale fill.

Three limits to know when you write a custom theme:

- The 3:1 threshold decides whether a fill can be seen on the page. It does
  not promise the 4.5:1 that body-size text needs: a fill of `#909090` passes
  it and is 3.2:1 as text. Choose a fill of 4.5:1 or more if it will also be
  text, or set `role.<name>` and a paler fill.
- Only colors that can be measured are replaced: hex and `rgb()` values. A
  named color such as `yellow` is used as it is.
- `light` and `disabled` have no `role` color and always use their fill.

So, when a custom fill is pale, set `button.<name>.bg` and `role.<name>`
together, as hex.

## Typography

`Typography` has one component per step. Headings are bold.

| Component             | Size | Line height |
| --------------------- | ---: | ----------: |
| `Typography.Title`    |   36 |        50.4 |
| `Typography.Heading1` |   28 |        39.2 |
| `Typography.Heading2` |   26 |        36.4 |
| `Typography.Heading3` |   24 |        33.6 |
| `Typography.Heading4` |   22 |        30.8 |
| `Typography.Heading5` |   20 |          28 |
| `Typography.Body1`    |   18 |        25.2 |
| `Typography.Body2`    |   16 |        22.4 |
| `Typography.Body3`    |   14 |        19.6 |
| `Typography.Body4`    |   12 |        16.4 |

`TypographyInverted` has the same steps in `text.contrast`, for text on a
surface of the opposite tone.

`$fontWeight` changes the weight of one text: `normal`, `bold` or `thin`.

```tsx
<Typography.Body1 $fontWeight="bold">Total</Typography.Body1>
```

With a font from the provider it picks the file of that weight, so the font
has to name one: without a `bold` or `thin` name in `families`, that weight
is drawn with the `normal` file. A `fontWeight` in `style` picks no file: on
Android a font file has one weight, and the system only thickens it.

Text uses the platform font unless you pass a font to the provider; see
[Fonts](../../README.md#fonts).

## Sizes the components share

These are not tokens you can override yet, but they are consistent, so your own
components can match them.

| What                               | Value                                                                               |
| ---------------------------------- | ----------------------------------------------------------------------------------- |
| Touch target of a control          | 44 points on each side with room around it; see [Accessibility](./accessibility.md) |
| Corner radius of surfaces          | 8 (cards, menus), 16 (bottom sheet)                                                 |
| Corner radius of buttons           | 4 by default, `borderRadius` prop                                                   |
| Pills (`Badge`, `Chip`)            | half their height                                                                   |
| Horizontal padding inside surfaces | 16                                                                                  |
| Gap between an icon and its text   | 6 to 12                                                                             |

## Responsive flags

`useCPK().media` reports `isPortrait`, `isMobile`, `isTablet` and `isDesktop`
for the current window, with breakpoints at 767 and 992. The same flags are on
`theme` for kstyled templates.
