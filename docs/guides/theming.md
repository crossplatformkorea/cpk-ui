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
| `text.placeholder` | `#787878` / `#909090` | Placeholders, unselected tabs          |
| `text.disabled`    | `#BEBEBE` / `#6D6D6D` | Disabled text                          |
| `text.validation`  | `#DA0000` / `#FF2C2C` | Error messages                         |
| `text.contrast`    | `#FFFFFF` / `#000000` | Text on a surface of the opposite tone |

### `role`: meaning

| Token                   | Default                                             | Use                           |
| ----------------------- | --------------------------------------------------- | ----------------------------- |
| `role.primary`          | `#1B1B1B` / `#FFFFFF`                               | The main action and selection |
| `role.secondary`        | `#3D8BFF` / `#3D8BFF`                               | A second emphasis             |
| `role.success`          | `#1CD66C` / `#2FFA86`                               | Done, positive                |
| `role.warning`          | `#E2B101` / `#F4CC3E`                               | Needs attention               |
| `role.danger`           | `#F84444` / `#FF3C3C`                               | Destructive, error            |
| `role.info`             | `#307EF1` / `#2998FF`                               | Neutral information           |
| `role.accent`           | `#6BF3C5` / `#4AE3AD`                               | Decorative highlight          |
| `role.link`             | `#A351F4` / `#A351F4`                               | Links                         |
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
| `button.secondary` | `#3D8BFF` / `#3D8BFF` | `#FFFFFF` / `#000000` |
| `button.success`   | `#1CD66C` / `#2FFA86` | `#FFFFFF` / `#000000` |
| `button.danger`    | `#F84444` / `#FF3C3C` | `#FFFFFF` / `#000000` |
| `button.warning`   | `#E2B101` / `#F4CC3E` | `#FFFFFF` / `#000000` |
| `button.info`      | `#307EF1` / `#2998FF` | `#FFFFFF` / `#000000` |
| `button.light`     | `#E8E8E8` / `#313131` | `#232323` / `#FFFFFF` |
| `button.disabled`  | `#EDEDED` / `#292929` | `#BEBEBE` / `#474747` |

> In the light theme, white text on the success, warning, secondary, danger
> and info fills is below the 4.5:1 contrast that WCAG AA asks for. This is
> tracked in the [1.0.0 roadmap](https://github.com/crossplatformkorea/cpk-ui/issues/45).
> Until it is settled, override `button.*.text` or `button.*.bg` if your app
> has to meet AA.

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

Text uses the platform font unless you pass a font to the provider; see
[Fonts](../../README.md#fonts).

## Sizes the components share

These are not tokens you can override yet, but they are consistent, so your own
components can match them.

| What                               | Value                               |
| ---------------------------------- | ----------------------------------- |
| Touch target of every control      | at least 44 points                  |
| Corner radius of surfaces          | 8 (cards, menus), 16 (bottom sheet) |
| Corner radius of buttons           | 4 by default, `borderRadius` prop   |
| Pills (`Badge`, `Chip`)            | half their height                   |
| Horizontal padding inside surfaces | 16                                  |
| Gap between an icon and its text   | 6 to 12                             |

## Responsive flags

`useCPK().media` reports `isPortrait`, `isMobile`, `isTablet` and `isDesktop`
for the current window, with breakpoints at 767 and 992. The same flags are on
`theme` for kstyled templates.
