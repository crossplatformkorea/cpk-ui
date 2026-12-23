# Changelog

All notable changes to cpk-ui are documented here.

## 1.1.1 - 2026-12-23

Fixes for `Calendar`, the spinner of a loading `Button` and `Select` errors.

The default first column of `Calendar` changes in some regions; see below. A
`weekStart` of your own is used as before.

### Changed

- The `react-native` peer range starts at 0.78 instead of 0.76. No app loses a
  version it could use: React Native 0.76 and 0.77 need React 18 and cpk-ui 1.x
  needs React 19, so the two could not be installed together.

### Fixed

On every platform:

- `Calendar` without `weekStart` starts the week on the day CLDR 49 gives for
  the region of the locale. The table it used was out of date.
  - Monday instead of Sunday: Argentina, Bolivia, Chile, mainland China,
    Ecuador and Uruguay.
  - Monday instead of Saturday: the United Arab Emirates.
  - Sunday instead of Saturday: Saudi Arabia and Yemen.
  - Sunday instead of Monday: American Samoa, Antigua and Barbuda, the Bahamas,
    Bangladesh, Belize, Bhutan, Botswana, Cambodia, Dominica, El Salvador,
    Ethiopia, Guam, Iceland, Laos, Malta, the Marshall Islands, Mozambique,
    Myanmar, Nepal, Pakistan, Portugal, Samoa, Trinidad and Tobago, the US
    Virgin Islands and the US outlying islands.
  - Friday instead of Monday: the Maldives.

  The day comes from the same table on Hermes, on a server and in a browser.
  With a Monday start, week numbers follow ISO 8601.

- The spinner of a solid `Button` can be seen while it loads. It was close to
  white on the light gray of a loading button, and dark on dark gray in the
  dark theme.
- `SwitchToggle` draws its thumb in `circleColorOff` while it is off. A color
  of your own came out as a different one.
- `EditText` keeps a `label` function's element mounted when the field gains
  or loses the focus. It was mounted again each time, which lost its state.

For a screen reader:

- `Select` announces its `error` when it appears, as `EditText` does.
- `Slider` reads 0.3, not 0.30000000000000004, when it has no `formatValue`.

With the keyboard, on the web:

- `Calendar` leaves the keys pressed in its header to the control that has the
  focus. A `Select` or `Tabs` in `renderHeader` lost its arrow keys to the
  days, and Space chose a day.

For developers:

- The package contains its `LICENSE` file.

## 1.1.0 - 2026-12-23

Fixes for the keyboard, screen readers, large text and right-to-left layouts,
and a `testID` on three more components. No code needs to change.

### Added

- `Accordion`, `Checkbox` and `RadioGroup` take a `testID`.
- `snackbar.open()` takes `closeAccessibilityLabel`, which names the X button
  for a screen reader. The name was fixed English text.
- kstyled 0.5 is accepted next to 0.4.1.
- `snackbar.open()` with `timer: Infinity` keeps the message until its button
  is pressed or `close()` is called. It closed at once.

### Fixed

On every platform:

- `CpkProvider` with `initialThemeType` keeps the theme the user chose with
  `changeThemeType()` when the system switches between light and dark.
- `BottomSheet` returns to its place when a drag down does not close it
  because `visible` stays `true`, and when it is opened again while it
  closes. It stayed partly or fully off the screen.
- `AlertDialog` scrolls a string `body` that is taller than the window. The
  actions were pushed off the screen.
- `Menu` follows its anchor when the window is resized or the anchor moves
  while the menu is open.
- `SwitchToggle` no longer slides when it mounts or when `duration` changes,
  and continues from where the thumb is when it is pressed again mid-slide.
- `LineChart` leaves out labels that would run into each other, and keeps the
  labels at the ends inside the chart. The label of the selected point is
  always drawn.
- `Fab` keeps the colors of its actions while they slide back, instead of
  turning them gray first.
- `Avatar` no longer retries a broken image on every render when `source` is
  written inline.
- `PageIndicator` draws the outline of its dots at 3:1 or more against the
  page. In the dark theme they could hardly be seen.
- `Chip` and `Badge` grow with the system text size, which cut their text off.
  The initials of an `Avatar` keep the size of the avatar.
- `StatusBarBrightness` shows dark icons on the light theme an app gets when
  the system reports no color scheme.
- `Accordion` rows with `onPressItem` are buttons for a screen reader. Leave
  `onPressItem` out when `renderItem` draws a control of its own: on the web a
  button inside a button is invalid.
- `Calendar` hides the pages beside the visible one from assistive
  technology. A test that reads them by `testID` with React Native Testing
  Library needs `{includeHiddenElements: true}`.

With the keyboard, on the web:

- `Select` opens with Space, Up and Down, and with `error` it is reported as
  invalid.
- `Tabs` and a `SegmentedControl` with `role="tablist"` select the focused tab
  with Space. A `Tabs` whose selected tab is disabled or missing can be
  reached with Tab.
- A control pressed with Space is pressed once while the key is held down.
- `Calendar` always has a day in the tab order on the visible page, also with
  `showOutsideDays={false}`.

In a right-to-left layout:

- `Calendar` on the web shows the month its title names, and a swipe turns
  the page the way it goes. It showed the month before.
- `TimePicker` keeps the hour to the left of the minute: 8:30 was drawn as
  30:8.
- `LineChart` selects the point that is pressed on iOS and Android, not the
  one mirrored across the chart.
- `Rating` fills the half of a star that belongs to the score.
- On the web, `SegmentedControl` rounds its outer corners, the actions of an
  `AlertDialog` keep their gap, and the spacing in `Chip`, `EditText` and an
  `Accordion` with its toggle on the left is mirrored. A pinned `Badge` moves
  to the left corner, as on iOS and Android.

For developers:

- `Fab` and the animation hooks no longer log a native driver warning on the
  web.
- `Card` returns `ReactElement`. Its type named the global `JSX` namespace,
  which React 19 no longer has.

### Documentation

- The supported versions page says what is run on an Android emulator and an
  iOS simulator. The accessibility guide lists the keys of `Select` and the
  components that follow the layout direction. The migration guide reads the
  theme from `useCPK()`; `useTheme()` is not exported.

## 1.0.0 - 2026-12-12

The first stable major, published under `latest`. It is the same code as
1.0.0-alpha.1; the install lines in the README, the installation guide and
the site no longer ask for the `alpha` tag. Everything since 0.9.4 is in the
two alpha entries below.

## 1.0.0-alpha.1 - 2026-12-12

The second prerelease of 1.0.0, published under the `alpha` tag. An app on
1.0.0-alpha.0 needs no change to update.

### Added

- `SegmentedControl` takes `variant="capsule"`: a rounded track of a fixed
  height on which the selected segment is a shorter capsule, for a compact
  filter above a list. `colors` sets the track, the selected fill and the
  text, for a color that is data. `role="tablist"` makes the segments tabs,
  and `maxFontSizeMultiplier` limits how far their text grows (1.25 by
  default for a capsule, whose height is fixed).
- `OptionList`: a list of options to choose one from, shown in place, with
  an optional search field, a `check` or `radio` mark, and dividers.
- `ColorIconPicker`: a row of color swatches and a grid of grouped icons,
  with an optional search field. `presentation="modal"` opens it in a sheet
  whose Apply button reports the draft.
- `Select` takes `searchable`, `searchPlaceholder` and `emptyText` for a long
  list, and `confirmText` for a button that reports the marked option.

### Fixed

- `BottomSheet` sits above the keyboard, so a search field in a sheet is not
  covered while it is typed in.
- An option, a swatch or an icon under a search field takes the first tap
  while the keyboard is open, also in a sheet opened from a scroll view.

### Documentation

- The migration guide lists every default that is drawn differently from
  0.9 and how to get the 0.9 look back, and removing `$fontWeight` from body
  text is a step of its own.

## 1.0.0-alpha.0 - 2026-12-09

The first prerelease of 1.0.0, published under the `alpha` tag.

### Breaking

- Types and test ids that changed because the old ones did nothing or
  collided. Each has a one-line edit in the
  [migration guide](https://github.com/crossplatformkorea/cpk-ui/blob/main/docs/guides/migrating-to-1.0.md):
  - `CalendarRef.goToMonth`, `goToToday`, `next` and `previous` no longer
    take an `animated` argument, and `CalendarLabels.selected` is gone.
    Neither was ever read.
  - `LoadingIndicatorProps.disabled` is removed. It did nothing.
  - `snackbar.open()` and `alertDialog.open()` require their options. A call
    without anything to show used to open an empty bar or dialog.
  - `Rating` puts `testID` on its outer view and `${testID}-star-1` to
    `-star-5` on the stars, instead of the same id on all five.
  - A `Calendar` with a custom `testID` derives the ids of its parts from it
    (`${testID}-header`, `${testID}-day-2026-03-12`). With the default
    `testID` nothing changes.
- The text font is opt-in. `CpkProvider` no longer loads Pretendard by
  default; text uses the platform font, and an app that does not ask for
  Pretendard ships 4.9 MB less. To keep the previous look, pass the font:

  ```tsx
  import {pretendard} from 'cpk-ui/fonts/pretendard';

  <CpkProvider font={pretendard}>
  ```

  `font` accepts any `{files, families}` object, so the same prop loads your
  own font. `setFontFamily` still works and overrides the provider font per
  weight. The font files moved from `components/uis/Icon/` to
  `fonts/pretendard/`; update the path if your `expo-font` config plugin or
  native asset linking names them.

- `getFontFamilies()` returns `undefined` when no font is configured.

### Changed

- `Button`, `IconButton`, `Checkbox`, `EditText`, `SwitchToggle`, `Rating`,
  `Accordion`, `LoadingIndicator`, `CustomPressable`, `StatusBarBrightness`
  and `RadioButton` skip a render when their parent renders with the same
  props. All but `RadioButton` were memoized only as the default export of
  their files, which the package does not export. `RadioButton` was memoized
  under its name in its own file, and the package exported the plain default
  of that file. 200 buttons below such a parent took 12.6 ms to update and
  take 0.9 ms. A test that looks one of them up by its type
  (`UNSAFE_getByType(Button)`) finds nothing now, except `EditText`; the
  [migration guide](./docs/guides/migrating-to-1.0.md) has what to query
  instead.
- `PageIndicator` reports its page to assistive technology from 1 to
  `count`, with the text of `formatAccessibilityValue` ("2 / 5" by default).
  It reported the range from 0 and no text.
- `ParallaxHeader` hides the content that has faded out, expanded or
  collapsed, from assistive technology. A test that looks inside it passes
  `includeHiddenElements`.
- A control drawn smaller than 44 points takes touches on a larger area, on
  iOS, Android and the web, also inside a parent that wraps it tightly. A
  side with room around it reaches 44 points. A side that meets a
  neighboring target stays as drawn:
  - A pressable `Avatar`, `IconButton`, `SwitchToggle` and the `Calendar`
    arrows: width and height.
  - `Checkbox` and `RadioButton`: height, and width when no text is beside
    the box or the circle.
  - `Chip`: height only. Its remove button is narrower than 44 points; on iOS
    and Android it takes 4 more points before it and 8 after it.
  - `SegmentedControl`: height. In a control too narrow for 44 point
    segments, the first and the last segment are also widened, away from the
    row. A segment between two others is not.
  - `Rating`: height in a row. In a column a whole step is widened, and a
    half step, 12 by 24 points at the default size, is not extended.

  A `hitSlop` in the `touchableHighlightProps` of an `IconButton` replaces
  its target, so `hitSlop={0}` leaves a small button as small as it is
  drawn.

- `Checkbox` and `RadioButton`: a `padding`, `paddingVertical` or
  `paddingHorizontal` in `styles.container` replaces the default padding of
  the row on every platform. On iOS and Android the default edges used to
  win, and only `paddingTop` and the other single edges replaced them.
- Space presses a `Checkbox`, a `RadioButton`, a `SwitchToggle` and a `Menu`
  item on the web. Their root is now a `Pressable`, so the pressed dimming
  applies at once instead of fading.
- `Checkbox`, `SwitchToggle` and `Fab` follow the reduce-motion setting.
- `EditText`: typed text in a resting field is drawn in the text color
  (`colors.basic`), not in the placeholder gray. `direction="row"` puts the
  label beside the field. Required and invalid are reported to assistive
  technology, and a string `error` is announced when it appears.
- `IconButton`: `color` colors the icon of `text` and `outlined` buttons, and
  a disabled button looks like a disabled `Button`: `text` stays transparent,
  `outlined` and `solid` take the disabled fill, and the icon is gray.
- `Calendar`: the first page is the one of `month`, else of `defaultMonth`,
  else the month of `value` or `defaultValue`, else the month of today. So a
  controlled `value` with neither `month` nor `defaultMonth` opens on its own
  month, and a later change of `value` does not turn the page. `minDate` and
  `maxDate` stop swiping, the keys and the ref methods, not only the header
  buttons. The week view shows the week of the anchor when `month` names a
  day, or when `defaultMonth` names a day and the calendar opens in the week
  view. A calendar that opens in the month view keeps only the month of
  `defaultMonth`. For an anchor that names only a month, switching to the week
  view shows the week of the selected day if the grid the month view draws
  includes that day: both months with `monthsToShow={2}`, and also a day that
  `showOutsideDays={false}` hides. Else it shows the week of today if that
  grid includes it, else the week of the 1st of the first month in the grid.
  Week mode shows one week whatever `monthsToShow` is. On the web the arrow
  keys move focus.
- `DonutChart`: `trackColor` is the ring behind the segments and `emptyColor`
  the ring when there is no data. `emptyColor` no longer colors the track
  behind segments. `DonutChartDatum.label` is optional.
- `PinchZoom` starts at its original size, 1 clamped into `minScale` and
  `maxScale`, instead of at `minScale`, and `setValues` keeps the content
  inside its bounds.
- `Snackbar` keeps its text and color while it fades out, and each instance
  has its own timer. `snackbarConfig` on `CpkProvider`, which was declared and
  ignored, now sets the defaults of every `snackbar.open()`.
- `AlertDialog`: `style` styles the full-window layer. It used to land on an
  empty view. On the web the backdrop is no longer a focus stop.
- `Accordion`: `defaultExpandedIndexes={[]}` opens nothing.
- `ErrorBoundary`: `fallback={null}` renders nothing instead of the default
  panel, and the default panel is announced as an alert.
- `Fab` lays its actions out correctly with a stable `icons` array, and its
  default `gap` is 12 on the web as on native.
- Disabled `Rating`, `SegmentedControl` and `SwitchToggle` are dimmed.
- A pressable `Avatar` dims while pressed. It is now a frame
  (`${testID}-frame`) with its button over it; `testID` stays on the button.
- An outlined or text `Button` with `color="light"` writes its label in the
  text color of the fill; the fill itself is too pale to read.
- `customTheme` is type-checked. `ThemeParam` was typed loosely enough to
  accept any object, so a misspelled group or token (`rol`, `role.brand`)
  compiled and was silently ignored. It is now a compile error; valid themes
  are unaffected.
- `SegmentedControl` keeps the type of its values, as `Select` and `Tabs` do:
  `onValueChange` reports the union of your `value`s instead of
  `string | number`.
- The providers no longer re-render every component that reads them when
  they render themselves. The theme, `media`, `changeThemeType`, and
  `useCPK().snackbar` and `.alertDialog` keep their identity until what they
  are made of changes: a parent re-rendering, a window resized within the same
  size class, or a `customTheme` written inline with the same content no
  longer reach the components below.
- The default colors meet WCAG AA. In the light theme `secondary`
  (`#3374D6`), `danger` (`#D93B3B`) and `info` (`#2C73DD`) are a little darker
  and keep white text; `link` is `#9B4DE8` and `text.placeholder` is
  `#767676`. The `success` and `warning` fills stay vivid (`#1CD66C`,
  `#E2B101`) and carry black text instead of white. Drawn on the page, where
  those two are too pale to see (an outlined `Button` or `Badge`, a text
  `Button`, the selected tab, the `Slider` and `ProgressBar` tracks, the
  outline of a `Checkbox`), `role.success` (`#128845`) and `role.warning`
  (`#927201`) stand in; a custom fill that can be made out against the page
  is used as it is. A checked `Checkbox` draws its mark in the fill's text
  color. In the dark theme `danger` and `text.validation` are `#FF4343` and
  `link` is `#AF68F5`. The accessibility audit now runs on every pull request
  and no longer lists a color contrast exception.
- `EditText` shows a resting label in the placeholder color instead of the
  disabled one, which was 1.85:1 on white. `Calendar` does the same for the
  days of adjacent months and for week numbers.
- An app that uses only the provider and simple components no longer loads
  Reanimated. `Snackbar`, which the provider always mounts, imported it for a
  single reduced-motion check and now reads React Native's own setting. That
  removed about 750 kB from such an app's web bundle.
- Three fewer packages to install. `ThemeProvider` now derives `media`
  (`isPortrait`, `isMobile`, `isTablet`, `isDesktop`) from React Native's
  `useWindowDimensions`, so `react-responsive`, `@expo/match-media` and
  `expo-screen-orientation` are no longer needed; you can uninstall the last
  two if nothing else in your app uses them. The breakpoints are unchanged
  (767 and 992). `isPortrait` now follows the window (height >= width) on
  every platform, so it is also correct in split-screen windows. In
  `desktop-first` mode, widths between 767 and 768 count as tablet instead of
  matching no size.
- The development app, tests and Storybook now run on Expo SDK 58
  (React Native 0.88, React 19.3, Reanimated 4.7, Worklets 0.13, Gesture
  Handler 3) and Storybook 11. Building Storybook needs Node 22.12 or later.
- `themeType` and `changeThemeType` are typed
  `'light' | 'dark' | null | undefined`, which the package exports as
  `ThemeType`, instead of React Native's `ColorSchemeName`, which React
  Native 0.88 narrowed to `'light' | 'dark'`.
- `EditText` refs are typed `ComponentRef<typeof TextInput>`, since
  `TextInput` is a function component in React Native 0.88.

### Added

- `$fontWeight` on every `Typography` and `TypographyInverted` component
  sets the weight of the text: `normal`, `bold` or `thin`, exported as
  `TypographyWeight`. With a configured font it picks the file of that
  weight, and with the platform font it sets `fontWeight`. A configured font
  needs a file for the weight: without a `bold` or `thin` name in its
  `families`, that weight is drawn with the `normal` file. The prop was in
  the types since 0.8 and ignored: the weight of the variant replaced it.
  Text that passed it is drawn at the weight it asked for now.
- Words a component says by itself can be translated: `labels` on
  `Accordion`, `EditText`, `Fab` and `Rating`, `accessibilityLabel` and
  `closeAccessibilityLabel` on `AlertDialog`, and `formatAccessibilityValue`
  on `PageIndicator`.
- `SwitchToggle` takes `disabled`.
- `SnackbarOptions.onActionPress`, so an action such as Undo can do
  something. `SnackbarTimer` is exported.
- An entry of `Fab` `icons` can be `{icon, accessibilityLabel}`.
- `accessibilityLabel` on `Icon`, `PinchZoom` (which then can be zoomed with
  accessibility actions and, on the web, the arrow keys), `RadioGroup`,
  `Rating`, `SegmentedControl` and each `SegmentedControlItem`. `Icon` also
  takes `testID`.
- `EditText` `inputRef` works, and a function passed as `startElement` or
  `endElement` is called with the color and the status.
- `Button` `styles.disabledText` is applied.
- `CalendarRef.setMode(mode, animated)` can switch without the transition.
- Every component exports the type of its props as `<Name>Props`. New:
  `CustomPressableProps`, `ErrorBoundaryProps`, `HrProps`, `RadioButtonProps`,
  `RadioGroupProps`, `SwitchToggleProps` and `TypographyProps`, with
  `RadioButtonStyles` and `RadioButtonSizeType`.

- `ButtonProps`: the props of `Button`, which were exported under the bare
  name `Props`. That name still works and is deprecated.
- `CpkTheme` and `ThemeParam` are exported: the type of the theme object and
  of `customTheme`. `DoobooTheme`, the name of an earlier library, is
  deprecated in their favor and goes away in 2.0.
- The list of public exports is recorded in `scripts/public-api.json` and
  checked by `components:check`, so an export cannot be added, removed or
  renamed without it showing in a diff.
- Every component module has its own entry: `import {Button} from
'cpk-ui/Button'` bundles that component alone (`RadioButton` comes with
  `cpk-ui/RadioGroup`). `cpk-ui/providers`, `cpk-ui/hooks`,
  `cpk-ui/utils` and `cpk-ui/types` resolve too. On a web export, a screen
  with a provider, a heading and a button adds 337 kB this way, against
  1,769 kB from the package root.
- A bundle budget: the consumer smoke test measures both numbers on every
  supported Expo SDK and fails when one passes `scripts/bundle-budget.json`.
- An accessibility audit, `node scripts/a11y-audit.js`: it runs axe-core on
  every story of the built Storybook in the light and the dark theme, and
  fails on any violation that `scripts/a11y-baseline.json` does not list.
- The documentation site has a Guides section: theming, migrating from 0.9,
  supported versions, versioning, performance, and the ReorderableList and
  AlertDialog guides. The pages render the files in `docs/`, so the site and
  the repository cannot drift apart.
- More of the repository is checked on every pull request: ESLint now lints
  `src` (its patterns had matched only the files at the root), TypeScript
  checks the test files too, `bun audit` fails on a high or critical
  advisory, and Jest fails when total coverage drops below 92% of lines or
  84% of branches.
- A device flow, `bun run e2e:ios` and `bun run e2e:android`: Maestro opens
  the menu, the bottom sheet, the select, the tooltip, the tabs and the
  slider in Expo Go and uses them. It found, on a simulator and an emulator,
  what the unit tests could not: a sheet handle that never received its drag
  inside a native modal, and a pinned badge whose "99+" was cut short. Both
  are fixed.
- `Tooltip`: a short label that appears next to an element on hover and
  keyboard focus, and on a long press on touch screens.
- `Select`: a field that opens a list in a bottom sheet to choose one value
  from, with a label, a placeholder and an error message.
- `Menu`: a short list of actions that opens next to the element that
  triggers it, stays inside the window and flips sides when there is no
  room. On the web the arrow keys, Home and End move between actions.
- `BottomSheet`: a panel that slides up over the current view. It closes on
  a press outside, a drag down on its handle, Escape, the Android back button
  and the VoiceOver escape gesture, unless `dismissible` is `false`.
- `Slider`: picks a number from a range by dragging, with optional steps.
  Assistive technology can adjust it, and on the web the arrow keys, Page
  Up, Page Down, Home and End change the value.
- `Tabs`: a tab bar that switches between views, with equal-width or
  scrollable tabs and an indicator that slides to the selected tab. On the
  web the arrow keys, Home and End move between tabs.
- `ProgressBar`: how much of a task is done (`value` from 0 to 1), or a
  sweeping segment while the amount of work is unknown. It reports its
  percentage to assistive technology and stops moving when the system asks
  to reduce motion.
- `Skeleton`: a placeholder in the shape of content that is still loading.
  It pulses unless the system asks to reduce motion and is hidden from
  assistive technology.
- `Chip`: a compact label for a filter, a choice or a tag. It can be a
  button (`onPress`), a toggle (`selected`) and removable (`onClose`), and
  accepts presses in a 44 point band.
- `Badge`: a count or short status, on its own or pinned to the corner of
  another element. Counts above `max` show as `99+`, a zero count hides the
  badge, and without `text` it is a dot.
- `Avatar`: a person or entity as an image, falling back to the initials of
  `name` and then to an icon when the image is missing or fails to load.
- Every pull request is now tested against Expo SDK 54, 55, 56, 57 and 58
  (React Native 0.81 to 0.88). See `docs/SUPPORT.md` for the matrix and the
  support policy.
- `babel-plugin-kstyled` is an optional peer dependency. Without it the
  components render the same through kstyled's runtime parser; with it the
  styles are compiled at build time, which remains the recommended setup. The
  whole test suite now runs in both modes.
- The published manifest has an `exports` map and `"sideEffects": false`.
  The root import, every existing deep import path
  (`cpk-ui/components/...`), the bundled font files and `package.json`
  resolve as before. Bundlers that honor `sideEffects` may drop unused
  components.

### Fixed

- `Checkbox` in a row, or in a parent that does not stretch it, keeps the
  width of its box and text on iOS and Android. It had no width there: its
  text was not drawn and the next element was drawn over it. Long text now
  wraps beside the box instead of running past the edge of the parent.
- `SegmentedControl` in a parent that does not stretch it, such as one that
  centers it, has segments as wide as their labels on iOS and Android. The
  labels were not drawn there. A text label too long for its segment ends in
  an ellipsis instead of breaking inside a word; an element passed as a
  label is drawn as it is.
- `Calendar`, `EditText`, `Select` and `Tabs` with `layout="fixed"` keep a
  width of their own on iOS and Android in a parent that is only as wide as
  its content, such as a view inside one that centers its children. There
  the days of a calendar were drawn over each other, a field was narrower
  than its placeholder or value, and the labels of the tabs were not drawn.
  A calendar there is now as wide as seven day numbers, a field as wide as
  its placeholder or value, and each tab as wide as its label. A `flex` in
  `styles.input`, `styles.container` or `styles.text` still replaces the
  default.
- `Calendar`: the circle of the selected day and of today fits a column that
  is narrower than the day number, as on a narrow phone at a large font
  scale. Its sides were cut off unless `selectionAnimation` was on.
- `getTheme()` without an argument threw instead of returning the light
  theme: it inspected the missing theme before checking for it.
- A disabled `ReorderableList` can be scrolled from the keyboard on the web:
  without handles to focus, the list itself takes focus.
- Disabled elements say so on the web: disabled `Calendar` days, a disabled
  `Chip` without a press action, the label of a disabled `Select`, and
  disabled `EditText` and `TimePicker` fields, which react-native-web
  rendered as read-only.
- `AlertDialog` is a modal view for VoiceOver and closes on its escape
  gesture. The area outside the dialog is no longer offered to assistive
  technology; a test that presses `alert-dialog-backdrop` now needs
  `{includeHiddenElements: true}`.
- `Calendar` on the web: a selected day is stated through `aria-pressed`
  (`aria-selected` is not valid on a button), and the short weekday labels,
  which carried row and column-header roles outside any grid, are hidden
  from assistive technology, as they already were on native.
- `LineChart` on the web states the selected point through `aria-pressed`.
- `Typography` on Android: a title and a heading use the `bold` file of a
  configured font that names one. They stayed on the regular file unless
  the font was Pretendard.
- `SwitchToggle` in a right-to-left layout moves its thumb toward the left,
  where the end of the track is. It moved toward the right, out of the track
  and over what was beside it.
- `PageIndicator` in a right-to-left layout moves its pill from the first
  dot, on the right, toward the left.
- `Tabs` keeps its indicator under the selected tab in right-to-left
  layouts, where React Native swaps `left` and `right`.
- `Slider`, `Tabs` and `ProgressBar` read the layout direction from the
  document on the web, where `I18nManager.isRTL` does not exist.
- A one-line `Button` label on the web ends in an ellipsis inside the
  button. A label longer than the button overflowed it on both sides.
- `EditText` on the web clips a placeholder longer than a one-line field.
  Safari drew it past the border of a boxed field.
- `Tooltip` shows on a long press on a touch screen on the web, as it does
  on iOS and Android. A phone's browser never showed it.
- `Calendar` mirrors its previous and next arrows in right-to-left layouts,
  where the previous button sits on the right. Both pointed the
  left-to-right way.
- On the web `Slider`, `ProgressBar`, `SwitchToggle` and `PageIndicator`
  read the direction where they sit, so a subtree with its own `dir` is
  followed, and they follow a `dir` that changes while they are mounted,
  such as a language switch, without a new layout.
- `getTextInputAccessibilityProps` no longer sets `accessibilityRole: 'text'`,
  which made screen readers announce a text input as static text, and no
  longer maps `required` and `invalid` to the unrelated `busy` and `selected`
  states. Both are announced through the hint instead.
- A checked `Checkbox` is visible again. Since the move to kstyled the box
  behind the check mark had no fill, and the mark is drawn in the page
  background color, so a checked box looked the same as an unchecked one.
  The box is filled with the checkbox color (the disabled color when
  disabled); `styles.checkbox` can still override it.
- Typography headings are bold in the platform font. The weight was only
  ever carried by the `Pretendard-Bold` family name, so without that font
  headings rendered at regular weight.
- The published manifest now declares every package the source imports.
  `expo-font` and `react-native-safe-area-context` are peer dependencies;
  they were already required at runtime but were not listed, so a missing one
  failed in the bundler instead of at install. The install commands in the
  README list them.
- `hyochan-welcome` and `react-native-web-hooks` are no longer dependencies.
  Nothing imported them, and the first ran a `postinstall` script in every
  consumer project.
- `Calendar` keyboard navigation also reads the key from React Native 0.88's
  native `onKeyDown` event shape (`nativeEvent.key`), not only the DOM
  `KeyboardEvent` that the web passes.
- `Calendar` no longer selects a disabled day from the keyboard. Enter and
  Space on a day outside `minDate`/`maxDate`, in `disabledDates`, rejected by
  `isDateDisabled` or marked `disabled` now leave the selection and `onChange`
  alone, as a press already did.

### Documentation

- README shows the `GestureHandlerRootView` that Gesture Handler 3 requires
  above `Calendar`, `PinchZoom` and `ReorderableList`, and notes that Expo
  SDK 58 apps install `@expo/vector-icons` themselves.
- [A benchmark](./docs/BENCHMARK.md) builds the same three screens with
  cpk-ui and with React Native Paper, React Native Elements, Tamagui and
  gluestack-ui v1, and reports bundle size, mount time and update time, with
  the cases where cpk-ui is larger or slower. `bun run benchmark` reproduces
  it.
- Every component page on the [documentation site](https://ui.crossplatformkorea.com)
  now has the import, a complete usage example that is type-checked and
  rendered in the tests, a note above each variant, the accessibility notes,
  the props, the parts of `styles` and the types exported with the component.
- Every prop, and every field of an exported object type, has a comment. An
  editor shows it on hover, and a check fails when one is missing.
- New guides: Installation, Usage, Customizing a component, Responsive
  layout and Accessibility. The overview and the README state what the
  library is for: the basics, themeable, responsive by default.
- The site is drawn in black, white and gray, in a light and a dark theme
  that follow the system setting and the Theme switch.

## 0.9.4 - 2026-12-03

### Fixed

- `setFontFamily` no longer crashes web apps that nest `Text`. On the web a
  nested `Text` renders a bare `<span>` whose style react-native-web has
  already resolved; the font patch replaced that style with an array, which
  react-dom cannot assign (`Failed to set an indexed property [0] on
'CSSStyleDeclaration'`), so the screen fell into its error boundary. Nested
  web text is now left as react-native-web rendered it and inherits the font
  of its parent. Native text is unchanged.

## 0.9.3 - 2026-12-02

### Fixed

- `Snackbar` shows its message again on React Native 0.88. Its overlay spread
  `StyleSheet.absoluteFillObject`, which React Native 0.88 removed, so the
  overlay fell into the root view's flow with zero height at the bottom of the
  window. Android then drew an empty coloured box and none of its text or
  dismiss button. The overlay now sets its absolute position itself.
- `Snackbar`'s surface is a plain view. As a `SafeAreaView` inside a
  full-window overlay it added the top and bottom insets to its own height;
  the overlay now keeps the surface clear of the bottom and side insets.

## 0.9.2 - 2026-11-30

### Fixed

- `Calendar` passes its collapse reaction's dependencies to Reanimated only on
  the web. From Reanimated 4.8 native ignores them and logs a development
  warning on every render that passes them; earlier versions derive the same
  dependencies from the worklet's closure when the array is omitted.

## 0.9.1 - 2026-11-30

### Fixed

- `CpkProvider` no longer stays on its loading indicator forever when the
  bundled fonts fail to load. It ignored the `useFonts` error and mounted its
  children only after a successful load, so a failed or stalled font load kept
  the app, and anything inside it that hides a native splash screen, from
  ever appearing. It now mounts the children with the platform fallback font
  when the load fails or has not finished within `fontLoadTimeout` (default
  `10000` ms; `Infinity` waits for the load to settle). A successful load
  still holds the children until the fonts are ready.
- `CpkProvider` seeds its `SafeAreaProvider` with `initialWindowMetrics`
  (unless a parent safe-area provider already supplies insets), so its
  children mount on the first render instead of waiting for the native view
  to report insets.

### Added

- `CpkProvider` takes `onFontError(error)`, called with the load error or a
  `FontLoadTimeoutError`; without it, development builds log a warning.
  `DEFAULT_FONT_LOAD_TIMEOUT` and `FontLoadTimeoutError` are exported.

## 0.9.0 - 2026-11-30

### Fixed

- `EditText` draws its caret and selection handles in the focused text colour
  (`colors.focused`, else `text.basic`) instead of the 10–16% alpha
  `role.underlay` tint, which left them nearly invisible. Android keeps the
  separately drawn selection highlight translucent (`role.underlay`); iOS
  derives its highlight from the tint. `textInputProps` still override
  `selectionColor`, `cursorColor` and `selectionHandleColor`; a caller
  `selectionColor` alone keeps React Native's own caret and handle fallback.
  The helper `editTextSelectionColors` is exported.
- `Snackbar` no longer blocks the screen behind it. It rendered inside a
  full-screen transparent `Modal`, whose native window captures every touch
  on iOS and Android. It is now a touch-transparent overlay
  (`pointerEvents: 'box-none'`) at the end of `CpkProvider`'s root view: only
  the snackbar surface takes touches. It keeps the 200 ms fade (skipped under
  reduced motion) and unmounts once hidden. Because it is no longer a native
  window, it is drawn under natively presented screens (iOS modal stack
  screens, React Native `Modal`) rather than above them.

### Added

- `Button` takes `numberOfLines` for string labels. The default stays `1`;
  `0` (no limit) or a larger number lets a long label wrap, shrinking and
  centring it inside the button.

## 0.8.1 - 2026-11-02

### Fixed

- `Calendar` day cells show only the day number in Korean, Japanese and
  Chinese. `Intl` appends `일` / `日`, which truncated two-digit days to `1…`.
  Native digits such as Arabic-Indic are kept.
- `Calendar` falls back to the bare day number on runtimes without
  `Intl.DateTimeFormat#formatToParts`.
- `LineChart` sizes its tooltip to the formatted value, counting full-width
  CJK glyphs as wider, so long amounts such as `₩1,284,000` stay inside it.
  The tooltip never grows past the chart frame (#27).

### Documentation

- Storybook uses Pretendard and cpk-ui's own tokens, opens with a live
  specimen built from the real components, and adds a 0.8.0 release page.
  DonutChart and LineChart move to a Charts section.

## 0.8.0 - 2026-11-02

First stable 0.8 release. It promotes everything shipped in 0.8.0-beta.0
through 0.8.0-beta.7 and adds the chart and selection-motion primitives that
were still on feature branches.

### Added

- `DonutChart`: accessible SVG donut with a track, segment gaps and centred
  `children` (#24).
- `LineChart`: responsive generic line chart with a value tooltip, compact
  and regular variants and an empty state. Read-only it is one labelled
  image (a series summary by default); with `onSelect` it is a group of
  point buttons whose touch areas reach halfway to their neighbours (#24).
- `SelectionFeedback`: a reusable spring pop for deliberate selections, with an
  imperative `play()` and an `active` state. `reducedMotion` can keep an item
  still but never overrides the system Reduce Motion setting (#25).
- `Calendar` `selectionAnimation`: pop the selected day only after a changed
  press or keyboard selection; only the visible paging slot plays it.
  `renderDay` receives `contentMaxSize` so custom cells fit the measured
  column at large font scales. Side by side months play a boundary date on
  its in-month copy (#25).
- `TimePicker`: hour and minute fields that follow a given locale's hour cycle,
  separator, segment order and day-period words, independent of the device
  language (#23, beta.7).
- `PageIndicator`: continuous page indicator driven by UI-thread pager
  progress, with reversal, bounds, accessible value and reduced motion
  (beta.3).
- `ReorderableList`: accessible FlashList-backed drag reordering. The patched
  JS-only `react-native-drax` engine and its MIT license are bundled in the
  package (beta.4).
- `AlertDialog` `renderHeader`, `renderBody` and `renderActions` slots and a
  dark scrim (beta.4).
- Controlled `Accordion` disclosures (beta.5).

### Changed

- `RadioButton` uses `SelectionFeedback` instead of its own `Animated` fade;
  `selectionAnimation` (default `true`) turns it off (#25).
- `Typography` defaults `lineBreakStrategyIOS` to `hangul-word`, so wrapped
  Korean keeps words whole on iOS; an explicit value still wins (#22, beta.6).
- `react-native-svg` (>=15) is now a declared peer dependency, required by the
  charts (#24).

### Fixed

- `Button` derives leading and trailing icon colours from the flattened final
  style, so nested style arrays use the consumer's last override (#24).
- `AlertDialog` avoids the Android keyboard (`padding` on every native
  platform); edge-to-edge modals no longer hide fields under it (#22, beta.6).
- `EditText` reserves a complete native line box, so wrapping placeholders and
  large font scales no longer clip (#20, beta.6), and exposes the native
  editable element to screen readers (beta.3).
- `PinchZoom` yields single-finger swipes at rest to a native pager (#21,
  beta.6).
- Android press feedback in `Button`, `IconButton` and `CustomPressable` is
  bounded to the control; bare icon buttons keep a transparent background
  (beta.5).
- `Button` keeps string labels on one line and preserves its native content,
  label and loading parents through press and loading transitions (#15,
  beta.2; beta.5; #17).
- Collapsed `Accordion` panels unmount their controls (beta.5).

### Verification

- 37 Jest suites and 430 tests; 29/29 public components have regression tests
  and stories (105 stories).
- `bun run test:all`, `bun run build`, `bun run e2e-smoke`,
  `bun run storybook:build` and `npm pack --dry-run` run again in the trusted
  publish workflow.

## 0.8.0-beta.1 - 2026-09-04

### Added

- Allow AlertDialog to stay mounted in controlled mode via `visible` and
  `onClose`, so live forms keep focus across parent re-renders.
- Keep the AlertDialog title on the same row as the close control, and ignore
  outside taps when `closeOnTouchOutside` is false.

### Changed

- Pad text buttons `8px 16px`, hug the label instead of stretching full width,
  restore a real pressed underlay, and skip the solid disabled fill on text
  buttons.

### Verification

- 23 Jest suites and 302 tests.
- TypeScript package build, Storybook web build, E2E smoke, and npm tarball
  validation included in the release process.

## 0.8.0-beta.0 - 2026-08-26

### Added

- Add a responsive, controlled Calendar with month/week paging, O(1) marker
  lookup, locale-aware labels, keyboard and screen-reader support, fixed-week
  geometry, light/dark palettes, and native/web swipe implementations.
- Add a list-agnostic ParallaxHeader and `useParallaxHeader` controller for
  Animated ScrollView, FlatList, and FlashList consumers on native and web.
- Accept a host-resolved `yyyy-MM-dd` today key so business-timezone calendars
  do not silently fall back to the device timezone.

### Changed

- Make Reanimated an explicit published peer for components that run scroll and
  calendar motion on the UI thread.
- Make the E2E smoke runner use the repository's Bun toolchain instead of an
  undeclared global npx installation.

### Verification

- 23 Jest suites and 294 tests.
- 23 of 23 public components and 69 component stories covered.
- TypeScript package build, Storybook web build, seven-part E2E smoke, and npm
  tarball validation included in the release process.

## 0.7.0 - 2026-07-11

### Upgrade

cpk-ui 0.7.0 requires the kstyled 0.4 compiler and runtime contract. Install
all three packages together:

```bash
bun add cpk-ui@0.7.0 kstyled@0.4.1
bun add --dev babel-plugin-kstyled@0.4.1
```

Enable strict compilation and keep the kstyled plugin before Reanimated:

```js
plugins: [
  ['babel-plugin-kstyled', {strict: true}],
  'react-native-reanimated/plugin',
];
```

### Added

- Add a branded Storybook workbench with light and dark themes, responsive
  viewports, accessibility checks, source panels, and component documentation.
- Cover all 21 public components with at least two state or usage stories.
- Add automated public component and Storybook coverage gates.
- Add explicit accessibility labels to loading and floating action states.
- Add controlled, interactive examples for form and disclosure components.

### Changed

- Move the development and published peer contract to kstyled 0.4.1.
- Replace placeholder examples with product-oriented states and copy.
- Align dialogs, snackbars, segmented controls, inputs, ratings, accordions,
  and floating actions with their web and native interaction contracts.
- Standardize Storybook navigation around foundations, actions, inputs,
  feedback, display, media, and system behavior.

### Fixed

- Preserve controlled values and state changes in interactive examples.
- Improve focus, pressed, expanded, selected, disabled, and alert semantics.
- Resolve responsive overflow and dark canvas sizing in compact web viewports.
- Remove orphan Storybook chunks and stale story-context imports.

### Performance

- Generate the icon font glyph map from the typed icon list instead of loading
  the 6.4 MB IcoMoon selection file at runtime.
- Exclude `selection.json` from the npm package.
- Reduce the package dry-run from about 5.5 MB to 3.9 MB compressed and from
  13.1 MB to 6.8 MB unpacked.

### Verification

- 21 Jest suites and 252 tests.
- 21 of 21 public components and 56 component stories covered.
- 57 web stories audited at desktop and mobile widths, with key compact mobile
  and tablet states checked separately.
- 56 native stories audited on both iOS and Android with unique screenshots and
  no runtime errors.
- Static Storybook, TypeScript package build, E2E smoke test, and npm tarball
  validation included in the release process.
