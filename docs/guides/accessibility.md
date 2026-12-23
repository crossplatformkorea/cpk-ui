# Accessibility

This page says what cpk-ui does for people who use a screen reader, a
keyboard, larger text or reduced motion, how that is checked, and what is left
to the application. Each component page has an Accessibility section with the
details for that component.

## What every component does

- **Role, name and state.** A control reports what it is (`button`,
  `checkbox`, `radio`, `switch`, `combobox`, `tab`), its name, and its state:
  disabled, checked, selected or expanded. The name comes from the visible
  text. Where there is none, the component takes an `accessibilityLabel`.
- **The same on the web.** react-native-web does not turn every React Native
  accessibility prop into an ARIA attribute, so the components also set the
  `aria-*` attributes the web needs.
- **Contrast.** axe's color contrast rule (WCAG AA) passes on every story in
  both themes. The
  [theming guide](./theming.md#a-fill-and-its-color-on-the-page) explains what
  to check when you change a color.
- **Touch targets.** A control drawn smaller than 44 points takes touches on
  a larger area without being drawn larger. The area reaches into the space
  around the control, also where a parent view wraps it tightly; only a parent
  that clips its overflow cuts it off. This is checked on an iOS simulator and
  an Android emulator by tapping just outside the drawn control. A side with
  room around it reaches 44 points. A side that meets a neighboring target
  stays as drawn, because the touches there belong to the neighbor; a larger
  `size` or fewer segments in the row give such a control room:
  - A pressable `Avatar`, `IconButton`, `SwitchToggle` and the arrows of
    `Calendar`: width and height.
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

- **Motion.** Components that animate read the system's reduce-motion setting
  and skip or shorten the animation: `Accordion`, `BottomSheet`, `Calendar`,
  `Checkbox`, `Fab`, `Menu`, `PageIndicator`, `ParallaxHeader`, `ProgressBar`,
  `SelectionFeedback`, `Skeleton`, `Snackbar`, `SwitchToggle` and `Tabs`.

## Keyboard, on the web

A pressable control takes focus and answers Enter and Space. That includes
`Checkbox`, `RadioButton`, `SwitchToggle` and the items of `Menu`, which
react-native-web alone presses on Enter only. These components handle more
keys:

| Component         | Keys                                                                                                           |
| ----------------- | -------------------------------------------------------------------------------------------------------------- |
| `Calendar`        | Arrow keys move focus by day and by week, Home and End to the ends of the week, Page Up and Page Down by month |
| `Menu`            | Up and Down move between items, Home and End to the first and last, Escape closes                              |
| `ReorderableList` | Up and Down on the handle move the item, without dragging                                                      |
| `Select`          | Enter, Space, Up and Down open the list                                                                        |
| `Slider`          | Arrow keys change the value by a step, Home and End set the minimum and maximum                                |
| `Tabs`            | Left and Right move between tabs, Home and End to the first and last, Space selects the focused tab            |
| `TimePicker`      | The AM and PM options are one tab stop; an arrow key moves to the other option and chooses it                  |
| `PinchZoom`       | With an `accessibilityLabel`: arrow keys zoom in and out, Home and End go to the smallest and largest scale    |
| `Tooltip`         | Opens on focus, closes on blur or Escape                                                                       |

## Right to left

`Calendar`, `Menu`, `PageIndicator`, `ProgressBar`, `Rating`,
`SegmentedControl`, `Slider`, `SwitchToggle`, `Tabs` and `Tooltip` follow the
layout direction: what fills, slides or opens from the left in English does so
from the right in Arabic or Hebrew, and the arrow keys swap with it. A
`LineChart` keeps its first point on the left, and a `TimePicker` its hour. Give `PageIndicator` its `progress` counted from the
first page; a horizontal `ScrollView` on Android reports its offset from the
left edge in a right-to-left layout. Native reads
`I18nManager.isRTL`; the web reads the direction of the document, or of the
element where a subtree has its own.

This is checked on Android and in a browser. On iOS the same code runs, but it
has not been checked in a right-to-left build.

## How it is checked

Every pull request builds the documentation site and runs
[axe-core](https://github.com/dequelabs/axe-core) on every story, in the light
and in the dark theme. A new violation fails the build.

One known exception is recorded with its reason in
`scripts/a11y-baseline.json`: a `Calendar` day is named by its full date,
which does not contain the visible day number as one run of text. The list can
only shrink: an entry that no longer occurs also fails the build until it is
removed.

axe reads the rendered web page. On native, the unit tests assert the role,
label and state each component sets. No automated check operates VoiceOver or
TalkBack.

## What the application supplies

- **A name for a control with no text.** An `IconButton` and a `SwitchToggle`
  show no words, so give them an `accessibilityLabel`. An action of a `Fab`
  and a segment of a `SegmentedControl` that shows an element take one too.
- **A label for a field.** Give `EditText` and `Select` a `label`, or an
  `accessibilityLabel` when the design has no visible label.
- **Words in the user's language.** `Calendar` and `TimePicker` take a
  `locale` for dates and times, and `TimePicker` names its fields in that
  language too. Where the JavaScript engine does not know the locale it uses
  the language of the device, and on an engine without `Intl.DisplayNames` the
  names are English. The other words a component says by itself are English
  until you pass them: `labels` on `Accordion`, `Calendar`, `EditText`, `Fab`
  and `Rating`, `closeAccessibilityLabel` on `AlertDialog`, `BottomSheet`,
  `Chip` and `Snackbar`, and `formatAccessibilityValue` on `PageIndicator`.
  `labels` on `TimePicker` replaces the names it found.
- **Text for a chart.** A chart is a drawing. Give `DonutChart` and
  `LineChart` an `accessibilityLabel` that says what the data shows.
- **Meaning that is not color alone.** `success` and `danger` are colors. Add
  an icon or text where the difference matters.

## Report a problem

An accessibility defect is a bug. Open an
[issue](https://github.com/crossplatformkorea/cpk-ui/issues) with the
component, the platform, the assistive technology and what it said or did.
