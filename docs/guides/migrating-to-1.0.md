# Migrating from 0.9 to 1.0

Every app does the first two steps. Step 3 is a look at your install. Steps 4
and 5 list what is drawn or behaves differently with no change to your code:
read them once and stop at the lines that name something your app uses. Step
6 is for your tests.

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

The typed text of `EditText` and the digits of `TimePicker` named Pretendard
themselves in 0.9. They now use the font of the provider like all other text.

## 2. Go through the text that passes `$fontWeight`

`$fontWeight` on `Typography` takes effect. The types have accepted it since
0.8, but the weight of the variant replaced it: 0.9 drew
`<Typography.Body1 $fontWeight="bold">` regular, and a heading with
`$fontWeight="normal"` bold. 1.0 draws each at the weight it asks for.

An app that passed the prop widely changes in every one of those places at
once: body text, rows of a list, and the labels it hands to buttons as
elements. In an app of some size that is dozens of texts, so find them
before you look at a screen:

Run them from the app's root; both skip `node_modules`.

```sh
# every text that passes the prop
grep -rn --include='*.tsx' --exclude-dir=node_modules '\$fontWeight' .

# body text only, also where the prop is on a later line or follows an arrow function
rg -U --glob '*.tsx' 'Typography(Inverted)?\.Body[1-4]\b(?:=>|[^>])*?\$fontWeight' .
```

For each one, decide:

- **Keep the 0.9 look: delete the prop.** Without it a body variant is
  regular and a heading is bold, which is what 0.9 drew whatever the prop
  said.
- **Keep the prop** where the weight it names is the one you want. That text
  now changes on screen.

With a font you configured, each weight takes its family from the font given
to `CpkProvider`, overridden per weight by `setFontFamily`. A
`setFontFamily({body: {normal: 'Inter'}})` over `pretendard` therefore draws
bold body text in `Pretendard-Bold`: set `bold` as well to change it. Only
when neither names a `bold` family does the text stay on the `normal` file.
The platform font needs nothing.

## 3. Check your install

- `expo-font` and `react-native-safe-area-context` are now declared peer
  dependencies. They were always needed; a package manager may now ask for
  them by name.
- `@expo/match-media` and `expo-screen-orientation` are no longer used. You
  can uninstall them if nothing else in your app needs them.
- `babel-plugin-kstyled` is optional. Keep it: it compiles styles at build
  time. Nothing changes if you already have it.

## 4. Looks that changed

Nothing here needs an edit to compile. Each line says what is drawn
differently, and how to bring the 0.9 look back where an app may want it.

- **Default colors** changed so that every default pair meets WCAG AA. In the
  light theme secondary, danger and info are a little darker, and so are
  `role.link` (`#A351F4` to `#9B4DE8`) and `text.placeholder` (`#787878` to
  `#767676`). Success and warning keep their fills and take black text; where
  they are drawn on the page (outlined and text variants, a selected tab, the
  default line of `LineChart`) the darker `role.success` and `role.warning`
  are used. In the dark theme `role.danger`, the danger button and
  `text.validation` are `#FF4343` (they were `#FF3C3C` and `#FF2C2C`), and
  `role.link` is `#AF68F5`. The [theming guide](./theming.md) lists the
  values. `customTheme` brings a 0.9 value back, for example white text on
  success with `{light: {button: {success: {text: '#FFFFFF'}}}}`; that pair
  is 1.9:1, which is why it is no longer the default.
- **A pale fill of your own** in `customTheme`, one under 3:1 against the
  page, is no longer what an outlined or text `Button`, an `IconButton` or
  the outline of a `Checkbox` is drawn with. They take the `role` color of
  the same name, so set that one too.
- **`Calendar`** draws the days of the adjacent months and the week numbers
  in `text.placeholder`. They were `text.disabled`, 1.85:1 on white, although
  they can be pressed. They are visibly darker. For the 0.9 look:

  ```tsx
  const {theme} = useTheme();

  <Calendar
    colors={{
      outsideText: theme.text.disabled,
      weekNumberLabel: theme.text.disabled,
    }}
  />;
  ```

- **`EditText`** draws the label of a resting field in `text.placeholder`,
  not `text.disabled`, for the same reason; `styles={{label: {color: ...}}}`
  sets another. Typed text in a resting field is in the text color, not in
  the placeholder gray; pass `colors={{basic: ...}}` for another color.
  `direction="row"` now puts the label beside the field, and no longer pads
  the text.
- **`Button`** with `color="light"` and `type="text"` or `"outlined"` writes
  its label in `button.light.text`. It used the pale fill itself, which could
  not be read on the page. `styles.disabledText` is applied to a disabled
  button; it was ignored.
- **`IconButton`** colors the icon of a `text` or `outlined` button with
  `color`. The default icon changes from the text color to the primary color,
  near black in the light theme and white in the dark one. A disabled
  button is gray on gray like a disabled `Button`: the icon is
  `button.disabled.text`, an outlined one is filled with `button.disabled.bg`
  and a text one stays clear.
- **`Checkbox`** shows its checked state again: the box is filled with the
  checkbox color, and the mark takes the text color of that fill, black on
  success and warning. Since 0.7 a checked box looked empty. If you worked
  around that through `styles.checkbox`, you can remove the workaround.
- **`SwitchToggle`** lays `onElement` and `offElement` over the track
  instead of in its row, so they no longer push the thumb.
- **A disabled `Rating` and `SegmentedControl`** are dimmed to 55%. They
  looked enabled.
- **`SegmentedControl`** keeps a label on one line and ends it in an
  ellipsis; it wrapped. The control no longer clips what overflows it.
- **`Fab`** on the web puts 12 points between its actions, as on iOS and
  Android. It was 60: pass `gap={60}` for that.
- **`LineChart`** draws its default line in the darker `role.success` of the
  light theme. `palette={{line: '#1CD66C', selectedPoint: '#1CD66C'}}` is the
  0.9 green.
- **`ErrorBoundary`** writes its default panel in darker text (`#B02A37` and
  `#565E64`).
- **Typography headings** are bold in the platform font. Before, they were
  only bold when Pretendard was loaded. On Android they also use the `bold`
  file of any configured font, not only of Pretendard.
- **Controls keep their width where nothing stretches them.** `Calendar`,
  `EditText`, `Checkbox` and `SegmentedControl` inside a parent that centers
  its children used to collapse to their padding on iOS and Android. They
  are as wide as their content there now. In a parent that stretches them
  nothing changes.
- **`Checkbox` and `RadioButton`** take a `padding`, `paddingVertical` or
  `paddingHorizontal` in `styles.container` on iOS and Android as well. The
  default padding of each edge used to win there.
- **`Checkbox`, `RadioButton` and `SwitchToggle`** dim at once while they are
  pressed, without the fade of 0.9. `Checkbox` and `SwitchToggle` follow the
  reduced motion setting of the system.
- **`Snackbar`** keeps its text and color while it fades out.

## 5. Behavior that changed

- **`media.isPortrait`** follows the window (`height >= width`) on every
  platform. On native it used to follow the device orientation, which is wrong
  in a split-screen window.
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
- **`DonutChart`**: if you set `emptyColor` to color the ring behind the
  segments, set `trackColor` instead. `emptyColor` is now the ring of a chart
  with no data.
- **`PinchZoom`** with `minScale` below 1 starts at its original size, not
  shrunk to `minScale`, and one finger pans it only once it is larger than
  that size. `setValues` keeps `translate` inside the bounds unless
  `allowEmpty` is set, and `onTranslateChanged` reports the value that was
  kept.
- **`Calendar`**: the first page is the one of `month`, else of
  `defaultMonth`, else the month of `value` or `defaultValue`, else the month
  of today. So a controlled `value` with neither `month` nor `defaultMonth`
  now opens on the month of `value`. A later change of `value` does not turn
  the page: set `month` to follow it. `minDate` and `maxDate` now also stop
  swiping, the keyboard and the ref methods. Enter and Space no longer select
  a disabled day. In week mode the calendar shows one week whatever
  `monthsToShow` says, and a month given without a day opens on the week of
  the selected day, else of today, else of the 1st.
- **`EditText`** calls a function passed as `startElement` or `endElement`
  with `{color, status}`; it was rendered as given. Where the field is both
  focused and hovered, the status handed to these functions and to a `label`
  or `error` function is `focused`. It was `hovered`.
- **`RadioGroup`** ignores a `testID` and an `accessibilityLabel` inside
  `radioType`. Each option keeps `radio-0`, `radio-1` and so on, and is named
  by its own label.
- **`Card`** with an `accessibilityLabel` and no `onPress` is one element
  for assistive technology, a group with that name. The label was ignored.
  On iOS what is inside such a card is no longer reached one by one: leave
  the label out where the content should be read as it is.
- **`LineChart`** hands `formatValue` 0 for a value that is not a finite
  number, as it already drew it.
- **Components outside a provider** draw with the light theme. A styled
  component without a `CpkProvider` above it could throw.
- **`media.isTablet`** in a desktop-first layout starts above 767 points,
  where it started at 768.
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

## 6. Queries in tests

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

`AccordionItem` is memoized too.

What a test reads from a component changed in these places:

| Component                             | Before                                                           | After                                                                                                                                                                                        |
| ------------------------------------- | ---------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `EditText`                            | `getByTestId('container')`                                       | The bordered view is `container-touch`; `container` is gone. The outer view is `edit-text`.                                                                                                  |
| `EditText`                            | No hint on the input                                             | `accessibilityHint` joins the placeholder, "Required" and "Invalid" with ". ", so a required field with an error reads "Required. Invalid". The error sits in a view that is always mounted. |
| `SwitchToggle`                        | `accessibilityState` equal to `{checked}`                        | `{checked, disabled}`. Match it with `toMatchObject`.                                                                                                                                        |
| `Rating`                              | No `accessibilityValue` on the outer view                        | `{text: '3 out of 5'}`.                                                                                                                                                                      |
| `RadioGroup`                          | The view around the options has no role                          | It is a `radiogroup` named by `accessibilityLabel`, else by `title`.                                                                                                                         |
| `TimePicker`                          | `accessibilityState.checked` on AM and PM                        | `props['aria-checked']`.                                                                                                                                                                     |
| `ReorderableList`                     | `accessibilityValue` on the handle                               | `aria-valuemin`, `aria-valuemax` and `aria-valuenow`.                                                                                                                                        |
| `Calendar`                            | `aria-selected` and `aria-disabled` on a day, on iOS and Android | `accessibilityState` only. The title is a live region on the web only.                                                                                                                       |
| `PageIndicator`                       | `accessibilityValue.now` could be a fraction during a swipe      | A whole number.                                                                                                                                                                              |
| `AlertDialog` on the web              | `role="alert"`                                                   | `role="alertdialog"`.                                                                                                                                                                        |
| `ErrorBoundary`                       | The default panel has no role                                    | It is an `alert`.                                                                                                                                                                            |
| `LineChart`, interactive, native      | `getByLabelText(summary)` returns the outer view                 | It returns the view `${testID}-drawing` inside it.                                                                                                                                           |
| `Fab`                                 | The first button in the tree is the first action                 | It is the main button.                                                                                                                                                                       |
| `LoadingIndicator` without a `testID` | Inner ids `undefined-image` and `undefined-activity-indicator`   | No ids.                                                                                                                                                                                      |
| `Typography` with a configured font   | A heading has `fontWeight: 'bold'` in its style                  | The weight is in the family name alone, such as `Pretendard-Bold`.                                                                                                                           |
| `FontLoadTimeoutError`                | A message that starts "bundled fonts did not load"               | "fonts did not load".                                                                                                                                                                        |

Controls under 44 points take touches outside what they draw. That adds a
view to the tree of `IconButton`, `Checkbox`, `RadioButton`, `SwitchToggle`,
`Rating`, `SegmentedControl` and the arrows of `Calendar`:
`touch-target-overhang` inside the control, or `touch-target` around an
`IconButton` on Android. A snapshot, or a count of the children of one of
these, changes.

## 7. Removed and renamed

Each of these did nothing or collided, so the edit is a deletion or a rename.

| Before                                                                                              | After                                                                                                                                                                                  |
| --------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `calendarRef.current.next(false)`, and the same argument on `previous`, `goToMonth` and `goToToday` | Drop the argument. It was never read. `setMode(mode, false)` does skip the calendar's own transition. With `collapseProgress` you drive the transition, and the argument does nothing. |
| `labels={{selected: ...}}` on `Calendar`                                                            | Delete the key. It was never read.                                                                                                                                                     |
| `<LoadingIndicator disabled />`                                                                     | Delete the prop. It did nothing.                                                                                                                                                       |
| `snackbar.open()` or `alertDialog.open()` with no options                                           | Pass the options. A call with nothing to show is ignored.                                                                                                                              |
| `getAllByTestId('rating')` for the five stars of `<Rating testID="rating" />`                       | `getByTestId('rating-star-1')` to `rating-star-5`; `rating` is the outer view.                                                                                                         |
| `getByTestId('calendar-header')` in a `Calendar` with `testID="booking"`                            | `getByTestId('booking-header')`. Every part takes the calendar's `testID` as its prefix; the default `calendar` gives the ids it always had.                                           |
| `fireEvent.press(getByTestId('alert-dialog-backdrop'))`                                             | `fireEvent(getByTestId('alert-dialog-backdrop', {includeHiddenElements: true}), 'responderRelease')`. The backdrop is no longer a button, and it is hidden from queries (section 6).   |

Four modules that were never exported from the package but could be imported
by their path are gone: `cpk-ui/hooks/usePerformance`,
`cpk-ui/utils/performanceTest`, `cpk-ui/test/testUtils`, and from
`cpk-ui/components/uis/Styled/StyledComponents` the names `ButtonWrapper`,
`ButtonText`, `CheckboxWrapper`, `SnackbarWrapper` and `SnackbarType`.

## 8. Deprecated

- `DoobooTheme` is deprecated. Use `CpkTheme`, which is now exported.
- The `Props` type of `Button` is deprecated. Use `ButtonProps`.

## Worth doing while you are here

- **Import from subpaths** where bundle size matters. A screen with a
  provider, a heading and a button adds 340 kB to a web bundle from
  `cpk-ui/Button` and `cpk-ui/providers`, against 1,787 kB from the package
  root. See [Performance](../PERFORMANCE.md).
- **New components**: Avatar, Badge, BottomSheet, Chip, Menu, ProgressBar,
  Select, Skeleton, Slider, Tabs and Tooltip.
