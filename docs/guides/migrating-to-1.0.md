# Migrating from 0.9 to 1.0

Most apps need the first step and nothing else. Steps 2 to 4 are for apps that
relied on a detail that changed.

## 1. Pass the font if you want Pretendard

`CpkProvider` no longer loads Pretendard by default. Text uses the platform
font unless you name families through `setFontFamily`, and an app that does
not ask for Pretendard ships 4.9 MB less. To keep the 0.9 look:

```tsx
import {CpkProvider} from 'cpk-ui';
import {pretendard} from 'cpk-ui/fonts/pretendard';

<CpkProvider font={pretendard}>
```

If your `expo-font` config plugin or native asset linking names the font
files, they moved from `cpk-ui/components/uis/Icon/` to
`cpk-ui/fonts/pretendard/`.

`getFontFamilies(isHeading)` returns `undefined` when there is neither a
provider font nor a `setFontFamily` override for that kind of text.

## 2. Check your install

- `expo-font` and `react-native-safe-area-context` are now declared peer
  dependencies. They were always needed; a package manager may now ask for
  them by name.
- `@expo/match-media` and `expo-screen-orientation` are no longer used. You
  can uninstall them if nothing else in your app needs them.
- `babel-plugin-kstyled` is optional. Keep it: it compiles styles at build
  time. Nothing changes if you already have it.

## 3. Behavior that changed

- **`media.isPortrait`** follows the window (`height >= width`) on every
  platform. On native it used to follow the device orientation, which is wrong
  in a split-screen window.
- **Default colors** changed in the light theme so that every default pair
  meets WCAG AA. Secondary, danger and info are a little darker. Success and
  warning keep their fills and take black text; where they are drawn on the
  page (outlined and text variants, a selected tab) the darker
  `role.success` and `role.warning` are used. The
  [theming guide](./theming.md) lists the values. `customTheme` brings a 0.9
  value back, for example white text on success with
  `{light: {button: {success: {text: '#FFFFFF'}}}}`; that pair is 1.9:1,
  which is why it is no longer the default.
- **`Checkbox`** shows its checked state again: the box is filled with the
  checkbox color. Since 0.7 a checked box looked empty. If you worked around
  that through `styles.checkbox`, you can remove the workaround.
- **Typography headings** are bold in the platform font. Before, they were
  only bold when Pretendard was loaded.
- **`Calendar` on the web** states a selected day through `aria-pressed`
  instead of `aria-selected`, and no longer exposes the short weekday labels to
  assistive technology. If you pass your own `dayAccessibilityLabel`
  formatter, keep the weekday in it.
- **`getTextInputAccessibilityProps`** no longer returns
  `accessibilityRole: 'text'` or the `busy` and `selected` states. Required
  and invalid are announced through the hint.
- **`customTheme` is type-checked.** A group or a token that does not exist,
  such as `rol` or `role.brand`, used to compile and do nothing. It is now a
  compile error: correct the name, or remove it.

## 4. Tests that query hidden elements

`AlertDialog` is now a modal view for assistive technology, so the area
outside the dialog is hidden from queries, as it is from VoiceOver:

```tsx
// before
screen.getByTestId('alert-dialog-backdrop');
// after
screen.getByTestId('alert-dialog-backdrop', {includeHiddenElements: true});
```

## 5. Deprecated

- `DoobooTheme` is deprecated. Use `CpkTheme`, which is now exported.
- The `Props` type of `Button` is deprecated. Use `ButtonProps`.

## Worth doing while you are here

- **Import from subpaths** where bundle size matters. A screen with a
  provider, a heading and a button adds 337 kB to a web bundle from
  `cpk-ui/Button` and `cpk-ui/providers`, against 1,769 kB from the package
  root. See [Performance](../PERFORMANCE.md).
- **New components**: Avatar, Badge, BottomSheet, Chip, Menu, ProgressBar,
  Select, Skeleton, Slider, Tabs and Tooltip.
