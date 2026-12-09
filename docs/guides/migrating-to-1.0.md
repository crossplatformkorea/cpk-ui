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
  only bold when Pretendard was loaded. On Android they also use the `bold`
  file of any configured font, not only of Pretendard.
- **`$fontWeight` on `Typography`** takes effect. The types have accepted it
  since 0.8, but the weight of the variant replaced it, so
  `<Typography.Body1 $fontWeight="bold">` was drawn regular. It is drawn bold
  now: look once over the text that passes the prop. With a font you
  configured, each weight takes its family from the font given to
  `CpkProvider`, overridden per weight by `setFontFamily`. A
  `setFontFamily({body: {normal: 'Inter'}})` over `pretendard` therefore
  draws bold body text in `Pretendard-Bold`: set `bold` as well to change it.
  Only when neither names a `bold` family does the text stay on the `normal`
  file. The platform font needs nothing.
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
- **`EditText`** draws typed text in a resting field in the text color, not
  in the placeholder gray; pass `colors={{basic: ...}}` for another color.
  `direction="row"` now puts the label beside the field, and no longer pads
  the text.
- **`IconButton`** colors the icon of a `text` or `outlined` button with
  `color`. The default icon changes from the text color to the primary color,
  which is the same black or white in the default themes.
- **`DonutChart`**: if you set `emptyColor` to color the ring behind the
  segments, set `trackColor` instead. `emptyColor` is now the ring of a chart
  with no data.
- **`PinchZoom`** with `minScale` below 1 starts at its original size, not
  shrunk to `minScale`.
- **`Calendar`**: the first page is the one of `month`, else of
  `defaultMonth`, else the month of `value` or `defaultValue`, else the month
  of today. So a controlled `value` with neither `month` nor `defaultMonth`
  now opens on the month of `value`. A later change of `value` does not turn
  the page: set `month` to follow it. `minDate` and `maxDate` now also stop
  swiping, the keyboard and the ref methods.
- **`themeType`** from `useCPK()` and `useTheme()` is typed
  `'light' | 'dark' | null | undefined`, which `cpk-ui` exports as
  `ThemeType`, where it was React Native's `ColorSchemeName`. React Native
  0.88 narrowed that type to `'light' | 'dark'`, so a function that takes a
  `ColorSchemeName` does not accept `themeType` there. Type its parameter as
  `ThemeType`, or pass `themeType ?? 'light'`.
- **`PageIndicator`** reports its page to assistive technology from 1 to
  `count`, with a text such as "2 / 5". It reported the range from 0 and no
  text. A test that reads `accessibilityValue` expects
  `{min: 1, max, now, text}`.
- **`snackbarConfig`** on `CpkProvider` now takes effect. If you passed it
  while it was ignored, its values become the defaults of every snackbar.
- **`AlertDialog` `style`** styles the full-window layer behind the dialog.
  Style the dialog itself with `styles.container`.
- **`ErrorBoundary` `fallback={null}`** renders nothing. Leave `fallback` out
  for the default panel.
- **`Accordion` `defaultExpandedIndexes={[]}`** opens nothing, even with
  `expandAllOnStart`.

## 4. Queries in tests

`AlertDialog` is now a modal view for assistive technology, so the area
outside the dialog is hidden from queries, as it is from VoiceOver:

```tsx
// before
screen.getByTestId('alert-dialog-backdrop');
// after
screen.getByTestId('alert-dialog-backdrop', {includeHiddenElements: true});
```

`Button`, `IconButton`, `Checkbox`, `EditText`, `SwitchToggle`, `Rating`,
`RadioButton`, `Accordion`, `LoadingIndicator`, `CustomPressable` and
`StatusBarBrightness` are memoized now, as `RadioGroup` and `TimePicker`
already were. A test that looks one up by its type finds nothing, as with
React Native's own `Pressable`. `EditText` is the exception: it forwards a
ref, and such a component is still found. Query what the user sees:

```tsx
// before
screen.UNSAFE_getByType(Button);
// after
screen.getByRole('button', {name: 'Save'});
```

`ParallaxHeader` hides the content that has faded out from assistive
technology: the expanded content of a collapsed header, and the collapsed
content of an expanded one. A query for something inside it needs the same
option:

```tsx
// before
screen.getByTestId('profile-collapsed-title');
// after
screen.getByTestId('profile-collapsed-title', {includeHiddenElements: true});
```

`StatusBarBrightness` draws nothing to query. Look up the `StatusBar` of
React Native that it renders:

```tsx
// before
screen.UNSAFE_getByType(StatusBarBrightness);
// after
screen.UNSAFE_getByType(StatusBar).props.barStyle;
```

## 5. Removed and renamed

Each of these did nothing or collided, so the edit is a deletion or a rename.

| Before                                                                                              | After                                                                                                                                                                                  |
| --------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `calendarRef.current.next(false)`, and the same argument on `previous`, `goToMonth` and `goToToday` | Drop the argument. It was never read. `setMode(mode, false)` does skip the calendar's own transition. With `collapseProgress` you drive the transition, and the argument does nothing. |
| `labels={{selected: ...}}` on `Calendar`                                                            | Delete the key. It was never read.                                                                                                                                                     |
| `<LoadingIndicator disabled />`                                                                     | Delete the prop. It did nothing.                                                                                                                                                       |
| `snackbar.open()` or `alertDialog.open()` with no options                                           | Pass the options. A call with nothing to show is ignored.                                                                                                                              |
| `getAllByTestId('rating')` for the five stars of `<Rating testID="rating" />`                       | `getByTestId('rating-star-1')` to `rating-star-5`; `rating` is the outer view.                                                                                                         |
| `getByTestId('calendar-header')` in a `Calendar` with `testID="booking"`                            | `getByTestId('booking-header')`. Every part takes the calendar's `testID` as its prefix; the default `calendar` gives the ids it always had.                                           |
| `fireEvent.press(getByTestId('alert-dialog-backdrop'))`                                             | `fireEvent(getByTestId('alert-dialog-backdrop', {includeHiddenElements: true}), 'responderRelease')`. The backdrop is no longer a button, and it is hidden from queries (section 4).   |

## 6. Deprecated

- `DoobooTheme` is deprecated. Use `CpkTheme`, which is now exported.
- The `Props` type of `Button` is deprecated. Use `ButtonProps`.

## Worth doing while you are here

- **Import from subpaths** where bundle size matters. A screen with a
  provider, a heading and a button adds 340 kB to a web bundle from
  `cpk-ui/Button` and `cpk-ui/providers`, against 1,787 kB from the package
  root. See [Performance](../PERFORMANCE.md).
- **New components**: Avatar, Badge, BottomSheet, Chip, Menu, ProgressBar,
  Select, Skeleton, Slider, Tabs and Tooltip.
