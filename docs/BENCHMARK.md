# Benchmark

The same three screens, built with cpk-ui and with four other React Native
component libraries, and measured for bundle size, mount time and update time.
One script builds and measures everything, so the numbers on this page can be
reproduced and checked.

This page gives the method first and the numbers after it. Read
[How to read this](#how-to-read-this) before drawing a conclusion from a
single cell.

## What is compared

| Implementation        | Package                               | Set up as its documentation says                                                                                                    |
| --------------------- | ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Baseline              | `react-native` only                   | `Pressable`, `Text`, `TextInput` and `Switch` with `StyleSheet`. No provider, no theme.                                             |
| cpk-ui                | `cpk-ui`, packed from this repository | `CpkProvider`, `babel-plugin-kstyled` in strict mode, subpath imports such as `cpk-ui/Button`.                                      |
| cpk-ui, root          | the same                              | The same file with every name imported from `'cpk-ui'`. The README documents both import styles.                                    |
| React Native Paper    | `react-native-paper`                  | `PaperProvider` with the Material 3 themes, and the `react-native-paper/babel` plugin that rewrites imports.                        |
| React Native Elements | `@rneui/themed`                       | `ThemeProvider` with `createTheme` inside a `SafeAreaProvider`, and `@react-native-vector-icons/fontawesome` for the checkbox icon. |
| Tamagui               | `tamagui`                             | `TamaguiProvider` with the default configuration `@tamagui/config/v6`, and the compiler through `@tamagui/metro-plugin`.            |
| gluestack-ui v1       | `@gluestack-ui/themed`                | `GluestackUIProvider` with `@gluestack-ui/config`.                                                                                  |

These four are general-purpose component libraries with a provider, a theme
and their own button, text field, checkbox and switch, which is what cpk-ui
is. Each is installed from npm at its latest stable release on the day of the
run. The exact versions are in the first result table. cpk-ui is built from
the source of this repository, so its rows describe the commit the run was
made on.

The baseline is not a library. It shows what the screens cost with no
component library at all, and it is the zero point of the bundle sizes.

### What is left out

- **The current gluestack-ui.** `@gluestack-ui/themed` is gluestack-ui v1, the
  last line published as a component package. Newer gluestack-ui is not a
  package: a CLI copies component source files into the app, styled with
  NativeWind. Its stable CLI (`gluestack-ui@v3-stable`) only runs
  interactively, and its current CLI (`gluestack-ui@latest`) installs alpha
  packages and a release candidate of NativeWind, so this script cannot pin
  and build either. The gluestack-ui row describes v1 only.
- **Utility-class styling** such as NativeWind on its own. It is a styling
  tool, not a set of components.

## The screens

Every implementation renders the same three screens with the same counts.
The layout around the components is the same React Native `View`s in all of
them. Inside it, each implementation uses its library's own components with
their default look: a filled button, a bordered text field where the library
has one, and the library's text component for every label.

| Screen      | Contents                                                       | What it shows                              |
| ----------- | -------------------------------------------------------------- | ------------------------------------------ |
| List        | 500 rows, each a text label and a button                       | The cost of mounting many small components |
| Form        | 30 text fields, 10 checkboxes, 10 switches and a submit button | The cost of mounting form controls         |
| 500 buttons | A counter label and 500 buttons whose props never change       | Re-rendering and theme switching           |

The source is in
[examples/benchmark](../examples/benchmark): one file for each implementation
in `src/impls`, written the way that library's documentation writes a button
or a text field.

## Method

### Building

`bun run benchmark` packs cpk-ui the way it is published (`npm pack ./lib`),
copies `examples/benchmark` to a temporary folder outside the repository and
installs everything there once. Every implementation is then exported from
that one installation with `expo export --platform web`: a production build,
minified by Metro, with the same Expo SDK, React, React Native and
react-native-web. The environment variable `BENCH_IMPL` chooses the
implementation, so a bundle contains one library.

### Measuring bundle size

The size of all JavaScript files of the export, as written and compressed
with gzip at level 9. "Added" is that size minus the size of the baseline
export. It is what the library, and the packages only it pulls in, add to an
app that already has React Native for the web. Metro does not remove unused
code, so a library that is imported from one entry point is bundled whole.
Fonts, images and CSS files are not counted.

### Measuring time

Each export is served from a local server and opened in headless Chromium
with Playwright. The CPU is slowed down 4 times through the DevTools
protocol, which brings a desktop processor closer to a phone and makes small
differences visible. The viewport is 412 by 915 CSS pixels.

The app has a small harness, `window.__bench`. It changes state inside
React's `flushSync` and reads `performance.now()` around it. Every operation
gives two numbers:

- **Until React commits.** The time `flushSync` takes: rendering every
  component, creating or updating the DOM and running effects.
- **Until the frame is drawn.** The time from the same start until the
  browser has finished the next frame, which adds style calculation, layout
  and paint.

The operations:

- **First mount.** The page is loaded, and the screen is mounted for the
  first time. This includes work a library does once, such as creating style
  rules.
- **Repeated mount.** The screen is unmounted and mounted again in the same
  page, five times.
- **20 re-renders.** With the 500 buttons mounted, their parent re-renders 20
  times. Only the number in the counter label changes. Every button gets the
  same label and the same `onPress` function each time, so a memoized button
  can skip the work.
- **Light to dark theme.** With the 500 buttons mounted, the theme is
  switched the way the library documents: `changeThemeType` in cpk-ui, the
  `theme` prop of `PaperProvider`, `setMode` in React Native Elements,
  `defaultTheme` in Tamagui and `colorMode` in gluestack-ui.

### Runs

A run loads a fresh page for each screen of each implementation 10 times.
The loads are interleaved: one round measures every implementation once,
then the next round starts, so a slow minute of the machine does not fall on
one library. In each load the first mount is measured once and every other
operation five times. A cell is therefore the median of 10 samples for a
first mount and of 50 samples for everything else, with the first and third
quartile in parentheses.

The script fails instead of reporting a number when a screen does not
contain the expected buttons, fields, checkboxes and switches, when the
counter label does not follow the re-renders, when the theme switch changes
no color on the screen, or when the page throws.

## Results of 2026-12-08

10 page loads for each screen of each implementation, 5 repeats in each load, CPU slowed down 4 times, viewport 412 by 915.

Chromium 159.0.8154.6, Node 22.22.0, Apple M4, 10 cores, 16 GB, darwin arm64.

expo 54.0.38, react 19.1.0, react-dom 19.1.0, react-native 0.81.5, react-native-web 0.21.4, metro 0.83.3.

### Bundle size

Kilobytes of JavaScript in the production web export. "Added" is the difference from the baseline.

| Implementation               | Version |   Raw | Gzip | Added raw | Added gzip |
| ---------------------------- | ------: | ----: | ---: | --------: | ---------: |
| React Native only (baseline) |         |   341 |  101 |           |            |
| cpk-ui, subpath imports      |   1.0.0 |   679 |  189 |      +339 |        +88 |
| cpk-ui, root import          |   1.0.0 | 2,107 |  504 |    +1,767 |       +402 |
| react-native-paper           |  5.15.5 |   883 |  241 |      +543 |       +140 |
| @rneui/themed                |   5.0.0 | 1,236 |  345 |      +895 |       +244 |
| tamagui                      |   3.3.3 | 1,253 |  331 |      +913 |       +230 |
| @gluestack-ui/themed         |  1.1.73 | 1,890 |  443 |    +1,549 |       +342 |

### First mount, until React commits

The first mount of the screen after a page load. Milliseconds, median (first quartile-third quartile).

| Implementation               | List, 500 rows | Form, 51 controls |   500 buttons |
| ---------------------------- | -------------: | ----------------: | ------------: |
| React Native only (baseline) |     59 (58-60) |        20 (20-22) |    50 (49-51) |
| cpk-ui, subpath imports      |  141 (141-144) |        53 (52-53) | 125 (123-126) |
| cpk-ui, root import          |  142 (140-142) |        51 (50-53) | 123 (123-128) |
| react-native-paper           |  230 (228-231) |        79 (76-81) | 208 (207-211) |
| @rneui/themed                |  127 (125-133) |        40 (40-42) | 108 (107-109) |
| tamagui                      |  148 (146-149) |     108 (106-110) | 146 (145-149) |
| @gluestack-ui/themed         |  257 (256-259) |     137 (135-140) | 214 (208-218) |

### First mount, until the frame is drawn

The same mounts, measured until the browser has drawn the frame. Milliseconds, median (first quartile-third quartile).

| Implementation               | List, 500 rows | Form, 51 controls |   500 buttons |
| ---------------------------- | -------------: | ----------------: | ------------: |
| React Native only (baseline) |     94 (93-97) |        40 (40-41) |    79 (78-79) |
| cpk-ui, subpath imports      |  185 (184-188) |        80 (79-81) | 165 (163-166) |
| cpk-ui, root import          |  188 (185-190) |        83 (81-83) | 163 (162-170) |
| react-native-paper           |  290 (288-292) |     132 (130-136) | 256 (255-259) |
| @rneui/themed                |  172 (169-179) |        67 (65-68) | 146 (144-150) |
| tamagui                      |  195 (193-197) |     113 (111-114) | 186 (184-188) |
| @gluestack-ui/themed         |  358 (356-360) |     187 (184-191) | 298 (291-306) |

### Repeated mount, until React commits

The screen is unmounted and mounted again in the same page. Milliseconds, median (first quartile-third quartile).

| Implementation               | List, 500 rows | Form, 51 controls |   500 buttons |
| ---------------------------- | -------------: | ----------------: | ------------: |
| React Native only (baseline) |     35 (34-37) |     7.6 (7.0-8.8) |    30 (29-32) |
| cpk-ui, subpath imports      |  104 (101-109) |        22 (22-23) |    89 (87-93) |
| cpk-ui, root import          |  105 (101-110) |        23 (23-25) |    91 (89-95) |
| react-native-paper           |  179 (173-186) |        34 (33-36) | 163 (157-168) |
| @rneui/themed                |     94 (92-99) |        15 (14-16) |    82 (79-84) |
| tamagui                      |     87 (85-91) |        40 (39-43) |    86 (84-91) |
| @gluestack-ui/themed         |  172 (168-183) |        38 (37-41) | 134 (131-139) |

### Repeated mount, until the frame is drawn

Milliseconds, median (first quartile-third quartile).

| Implementation               | List, 500 rows | Form, 51 controls |   500 buttons |
| ---------------------------- | -------------: | ----------------: | ------------: |
| React Native only (baseline) |     53 (52-57) |        12 (11-13) |    44 (43-47) |
| cpk-ui, subpath imports      |  136 (133-141) |        31 (31-33) | 117 (115-121) |
| cpk-ui, root import          |  138 (133-143) |        32 (31-33) | 119 (116-124) |
| react-native-paper           |  215 (208-223) |        55 (53-59) | 191 (186-198) |
| @rneui/themed                |  122 (120-127) |        20 (19-21) | 105 (102-108) |
| tamagui                      |  116 (113-120) |        43 (42-46) | 109 (107-115) |
| @gluestack-ui/themed         |  259 (255-272) |        62 (61-67) | 207 (203-210) |

### Update, until React commits

500 mounted buttons. The parent re-renders 20 times with a prop only a counter label uses, then the theme changes. Milliseconds, median (first quartile-third quartile).

| Implementation               |    20 re-renders | Light to dark theme |
| ---------------------------- | ---------------: | ------------------: |
| React Native only (baseline) |    352 (344-375) |                 n/a |
| cpk-ui, subpath imports      |       85 (82-91) |          75 (74-76) |
| cpk-ui, root import          |       86 (82-93) |          76 (74-78) |
| react-native-paper           | 2060 (2039-2093) |       146 (145-151) |
| @rneui/themed                | 1204 (1186-1226) |          59 (58-61) |
| tamagui                      |    856 (832-878) |       7.3 (6.9-7.9) |
| @gluestack-ui/themed         | 2526 (2499-2559) |       276 (274-288) |

### Update, until the frame is drawn

Milliseconds, median (first quartile-third quartile).

| Implementation               |    20 re-renders | Light to dark theme |
| ---------------------------- | ---------------: | ------------------: |
| React Native only (baseline) |    355 (346-378) |                 n/a |
| cpk-ui, subpath imports      |       88 (85-94) |          80 (80-83) |
| cpk-ui, root import          |       89 (86-96) |          82 (81-85) |
| react-native-paper           | 2065 (2044-2099) |       153 (152-158) |
| @rneui/themed                | 1208 (1190-1231) |          63 (62-65) |
| tamagui                      |    858 (835-882) |          23 (23-25) |
| @gluestack-ui/themed         | 2606 (2580-2644) |       481 (469-594) |

### Elements in the document

How many DOM elements each mounted screen consists of.

| Implementation               |  List | Form | 500 buttons |
| ---------------------------- | ----: | ---: | ----------: |
| React Native only (baseline) | 2,001 |  198 |       1,503 |
| cpk-ui, subpath imports      | 3,501 |  426 |       3,003 |
| cpk-ui, root import          | 3,501 |  426 |       3,003 |
| react-native-paper           | 3,001 |  485 |       2,503 |
| @rneui/themed                | 3,001 |  295 |       2,503 |
| tamagui                      | 2,501 |  284 |       2,003 |
| @gluestack-ui/themed         | 2,001 |  318 |       1,503 |

### Other runs

The tables are from one complete run with nothing else running on the
machine. Four more complete runs were made the same day: one like it, on the
code just before the version became 1.0.0, and three on a busier machine.
The medians of the first were within 10 percent of the ones above. Those of
the busy runs were up to 40 percent higher, and Tamagui's theme switch, a
time of a few milliseconds, took 12 ms in the busiest. The order of the rows
was the same in every column in all five, except between rows within a few
percent of each other:

- the two cpk-ui rows, which run the same component code;
- cpk-ui and Tamagui on the first mount of the list;
- cpk-ui and React Native Elements on the first mount of the form;
- Tamagui and gluestack-ui on the repeated mount of the form.

Treat differences of that size as ties.

The three busy runs were made before cpk-ui exported its memoized `Button`
from the package entry. Its 20 re-renders took 1,152 to 1,271 ms in them,
between Tamagui and React Native Elements. No other time of cpk-ui moved
by more than the difference between runs.

## How to read this

**It is a web build in Chromium, not a phone.** All six implementations
render through react-native-web or, for Tamagui, its own web renderer. On
iOS and Android the same components create native views, styles are resolved
differently, and the costs are distributed differently. A library that is
faster here is not necessarily faster on a device.

**What the benchmark does not measure:**

- Native rendering on iOS or Android.
- Animations, gestures and scrolling.
- Startup: loading and running the bundle, loading fonts, and starting
  native modules.
- Work after the measured frame. In a trial, the form of React Native Paper
  kept changing the document for about 90 ms after the frame it is measured
  to, and the form of React Native Elements made 10 more changes. No other
  screen changed after its frame.
- Memory.
- Accessibility, features and visual quality. The baseline is fast partly
  because it does less: it has no theme, no ripple or hover state and no
  loading state.

**Where cpk-ui is larger or slower:**

- **The root import.** Imported from `'cpk-ui'`, these screens add 1,767 kB
  of JavaScript (402 kB gzipped). That is more than any other row in the
  table. Imported from subpaths, the same screens add 339 kB (88 kB), less
  than the four other libraries. Nothing else differs between the two rows.
  [Performance](./PERFORMANCE.md#bundle-cost) says where the root import
  goes.
- **Against the baseline.** A cpk-ui screen takes 2.4 to 3 times as long to
  mount as the same screen written with React Native's own components, until
  React commits, and 2 to 2.7 times as long until the frame is drawn.
- **Against React Native Elements.** cpk-ui is slower in every mount column,
  by 9 to 47 percent, and in the theme switch (75 ms against 59 ms).
- **Against Tamagui.** cpk-ui is slower on the repeated mount of the list
  (104 ms against 87 ms) and on the theme switch (75 ms against 7.3 ms).
  cpk-ui re-renders every component that reads the theme.
- **Elements.** A cpk-ui button is 5 DOM elements, against 2 in the baseline
  and in gluestack-ui, 3 in Tamagui and 4 in React Native Paper and React
  Native Elements. More elements mean more style calculation and layout in
  the browser.

**Other things the tables show:**

- Only cpk-ui skips the unchanged buttons. Its `Button` is memoized, so 20
  re-renders of the parent cost 85 ms, less than one mount of the buttons
  and a quarter of the baseline, which renders its 500 `Pressable`s again
  each time. In every other row, 20 re-renders cost between 10 and 19 times
  one repeated mount. The skip needs the same props: this screen gives every
  button the same label and the same `onPress` function each time. A button
  that gets a new function on every render is rendered again in cpk-ui too.
- Tamagui's theme switch changes CSS variables on the web instead of
  rendering the buttons again, which is why that cell is small.
- The two cpk-ui rows run the same component code from bundles of different
  sizes. The differences between them show how much of a difference is
  noise.
- The libraries differ in how much they put in the document. The form is
  198 elements in the baseline and 284 to 485 in the libraries. The counts
  are in the last table.

**Limits of the setup:**

- `@tamagui/metro-plugin` 3.3.3 declares Metro 0.84.4 or newer, and Expo SDK
  54 bundles with Metro 0.83.3. The export succeeds, and a build without the
  plugin gave the same sizes and times within the spread. Tamagui can also
  write its theme CSS to a file at build time. The benchmark leaves that to
  the runtime, which changed none of the measured numbers in a trial.
- The Babel plugin of React Native Paper has no mapping for `MD3LightTheme`
  and `MD3DarkTheme`. Imported from the package root, as its theming guide
  shows, they bring the whole library into the bundle, and it adds 735 kB
  instead of 543 kB. The benchmark imports the two themes from
  `react-native-paper/lib/module/styles/themes`, so the plugin works.
- gluestack-ui v1 documents `react-native-svg` 13.4.0. The benchmark uses
  15.12.1, the version of Expo SDK 54, for every implementation.
- The spread is the variation between page loads on one machine. Two machines
  give different absolute numbers. Compare rows, not runs.

## Reproduce

```bash
bun install
bun run build
bunx playwright install chromium
bun run benchmark
```

A run takes about 25 minutes. It prints the tables above and writes
`benchmark.md` and `benchmark.json`, with every sample, to
`benchmark-results/`.

| Option           | Effect                                                                     |
| ---------------- | -------------------------------------------------------------------------- |
| `--only <names>` | Run a subset, for example `--only cpk-ui,paper`. The baseline always runs. |
| `--runs <n>`     | Page loads for each screen of each implementation. Default 10.             |
| `--out <dir>`    | Where the reports go.                                                      |
| `--keep`         | Keep the temporary app folder.                                             |
| `--dir <path>`   | Measure the builds a `--keep` run left in that folder, without building.   |

The implementation names are `plain`, `cpk-ui`, `cpk-ui-root`, `paper`,
`rneui`, `tamagui` and `gluestack`. To correct an implementation or add a
library, edit `examples/benchmark` and open a pull request with the new
tables.
