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
- **Motion.** Components that animate read the system's reduce-motion setting
  and skip or shorten the animation: `Accordion`, `BottomSheet`, `Calendar`,
  `Menu`, `PageIndicator`, `ParallaxHeader`, `ProgressBar`,
  `SelectionFeedback`, `Skeleton`, `Snackbar` and `Tabs`.

## Keyboard, on the web

A pressable control takes focus and answers Enter and Space, as
react-native-web's `Pressable` does. These components handle more keys:

| Component         | Keys                                                                                                     |
| ----------------- | -------------------------------------------------------------------------------------------------------- |
| `Calendar`        | Arrow keys move by day and by week, Home and End to the ends of the week, Page Up and Page Down by month |
| `Menu`            | Up and Down move between items, Home and End to the first and last, Escape closes                        |
| `ReorderableList` | Up and Down on the handle move the item, without dragging                                                |
| `Slider`          | Arrow keys change the value by a step, Home and End set the minimum and maximum                          |
| `Tabs`            | Left and Right move between tabs, Home and End to the first and last                                     |
| `Tooltip`         | Opens on focus, closes on blur or Escape                                                                 |

## Right to left

`Calendar`, `Menu`, `ProgressBar`, `Slider`, `Tabs` and `Tooltip` follow the
layout direction: what fills, slides or opens from the left in English does so
from the right in Arabic or Hebrew, and the arrow keys swap with it. Native reads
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

- **A name for a control with no text.** An `IconButton` shows no words, so
  give it an `accessibilityLabel`.
- **A label for a field.** Give `EditText` and `Select` a `label`, or an
  `accessibilityLabel` when the design has no visible label.
- **Words in the user's language.** `Calendar` and `TimePicker` take a
  `locale` for dates and times, and `labels` for the names of their controls.
- **Text for a chart.** A chart is a drawing. Give `DonutChart` and
  `LineChart` an `accessibilityLabel` that says what the data shows.
- **Meaning that is not color alone.** `success` and `danger` are colors. Add
  an icon or text where the difference matters.

## Report a problem

An accessibility defect is a bug. Open an
[issue](https://github.com/crossplatformkorea/cpk-ui/issues) with the
component, the platform, the assistive technology and what it said or did.
