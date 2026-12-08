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
| cpk-ui, subpath imports      |   0.9.4 |   679 |  189 |      +338 |        +87 |
| cpk-ui, root import          |   0.9.4 | 2,107 |  503 |    +1,766 |       +402 |
| react-native-paper           |  5.15.5 |   883 |  241 |      +543 |       +140 |
| @rneui/themed                |   5.0.0 | 1,236 |  345 |      +895 |       +244 |
| tamagui                      |   3.3.3 | 1,254 |  331 |      +913 |       +230 |
| @gluestack-ui/themed         |  1.1.73 | 1,890 |  443 |    +1,549 |       +342 |

### First mount, until React commits

The first mount of the screen after a page load. Milliseconds, median (first quartile-third quartile).

| Implementation               | List, 500 rows | Form, 51 controls |   500 buttons |
| ---------------------------- | -------------: | ----------------: | ------------: |
| React Native only (baseline) |     56 (56-58) |        19 (19-21) |    49 (49-49) |
| cpk-ui, subpath imports      |  139 (138-139) |        51 (51-53) | 122 (121-123) |
| cpk-ui, root import          |  139 (138-140) |        49 (48-50) | 120 (119-121) |
| react-native-paper           |  225 (224-225) |        76 (75-77) | 203 (202-208) |
| @rneui/themed                |  122 (121-127) |        40 (39-40) | 105 (104-106) |
| tamagui                      |  143 (142-144) |     105 (104-110) | 142 (141-144) |
| @gluestack-ui/themed         |  249 (247-251) |     131 (129-131) | 205 (204-206) |

### First mount, until the frame is drawn

The same mounts, measured until the browser has drawn the frame. Milliseconds, median (first quartile-third quartile).

| Implementation               | List, 500 rows | Form, 51 controls |   500 buttons |
| ---------------------------- | -------------: | ----------------: | ------------: |
| React Native only (baseline) |     88 (87-89) |        39 (38-40) |    77 (76-77) |
| cpk-ui, subpath imports      |  181 (180-183) |        79 (78-81) | 163 (161-163) |
| cpk-ui, root import          |  182 (180-183) |        77 (77-78) | 160 (157-161) |
| react-native-paper           |  279 (277-289) |     128 (127-129) | 250 (248-254) |
| @rneui/themed                |  164 (163-169) |        64 (63-64) | 143 (141-144) |
| tamagui                      |  186 (186-187) |     109 (108-114) | 181 (180-183) |
| @gluestack-ui/themed         |  347 (344-348) |     176 (174-180) | 286 (286-289) |

### Repeated mount, until React commits

The screen is unmounted and mounted again in the same page. Milliseconds, median (first quartile-third quartile).

| Implementation               | List, 500 rows | Form, 51 controls |   500 buttons |
| ---------------------------- | -------------: | ----------------: | ------------: |
| React Native only (baseline) |     35 (34-36) |     7.5 (6.7-8.4) |    29 (29-32) |
| cpk-ui, subpath imports      |   101 (99-108) |        22 (21-23) |    87 (85-92) |
| cpk-ui, root import          |   101 (99-108) |        22 (21-23) |    89 (87-94) |
| react-native-paper           |  175 (170-180) |        33 (32-36) | 158 (153-164) |
| @rneui/themed                |     92 (90-99) |        15 (14-16) |    79 (76-84) |
| tamagui                      |     85 (82-89) |        40 (38-43) |    85 (82-90) |
| @gluestack-ui/themed         |  167 (164-175) |        37 (35-40) | 131 (128-134) |

### Repeated mount, until the frame is drawn

Milliseconds, median (first quartile-third quartile).

| Implementation               | List, 500 rows | Form, 51 controls |   500 buttons |
| ---------------------------- | -------------: | ----------------: | ------------: |
| React Native only (baseline) |     52 (51-54) |        11 (10-12) |    43 (42-47) |
| cpk-ui, subpath imports      |  133 (130-139) |        30 (29-32) | 114 (113-118) |
| cpk-ui, root import          |  132 (130-140) |        31 (30-32) | 116 (113-122) |
| react-native-paper           |  210 (204-215) |        54 (52-57) | 186 (182-193) |
| @rneui/themed                |  118 (116-125) |        19 (19-21) |  102 (99-107) |
| tamagui                      |  113 (110-117) |        42 (40-45) | 108 (105-115) |
| @gluestack-ui/themed         |  255 (250-263) |        60 (59-65) | 202 (198-206) |

### Update, until React commits

500 mounted buttons. The parent re-renders 20 times with a prop only a counter label uses, then the theme changes. Milliseconds, median (first quartile-third quartile).

| Implementation               |    20 re-renders | Light to dark theme |
| ---------------------------- | ---------------: | ------------------: |
| React Native only (baseline) |    340 (335-350) |                 n/a |
| cpk-ui, subpath imports      |       83 (80-88) |          74 (73-75) |
| cpk-ui, root import          |       84 (80-88) |          74 (73-76) |
| react-native-paper           | 2012 (1990-2065) |       144 (142-148) |
| @rneui/themed                | 1161 (1145-1196) |          58 (57-61) |
| tamagui                      |    821 (808-838) |       6.8 (6.6-7.4) |
| @gluestack-ui/themed         | 2464 (2454-2518) |       272 (270-281) |

### Update, until the frame is drawn

Milliseconds, median (first quartile-third quartile).

| Implementation               |    20 re-renders | Light to dark theme |
| ---------------------------- | ---------------: | ------------------: |
| React Native only (baseline) |    342 (337-352) |                 n/a |
| cpk-ui, subpath imports      |       87 (83-90) |          80 (79-81) |
| cpk-ui, root import          |       87 (83-92) |          80 (78-82) |
| react-native-paper           | 2017 (1995-2070) |       151 (149-155) |
| @rneui/themed                | 1165 (1149-1200) |          62 (60-65) |
| tamagui                      |    824 (810-841) |          22 (22-23) |
| @gluestack-ui/themed         | 2544 (2534-2597) |       466 (461-477) |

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
machine. Three complete runs were made earlier the same day, on a busier
machine. Their medians were up to 29 percent higher, and the order of the
rows was the same in every column except between rows within a few percent
of each other:

- the two cpk-ui rows, which run the same component code;
- cpk-ui and Tamagui on the first mount of the list;
- cpk-ui and React Native Elements on the first mount of the form;
- Tamagui and gluestack-ui on the repeated mount of the form.

Treat differences of that size as ties.

Those three runs were made before cpk-ui exported its memoized `Button`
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

- **The root import.** Imported from `'cpk-ui'`, these screens add 1,766 kB
  of JavaScript (402 kB gzipped). That is more than any other row in the
  table. Imported from subpaths, the same screens add 338 kB (87 kB), less
  than the four other libraries. Nothing else differs between the two rows.
  [Performance](./PERFORMANCE.md#bundle-cost) says where the root import
  goes.
- **Against the baseline.** A cpk-ui screen takes 2.5 to 3 times as long to
  mount as the same screen written with React Native's own components, until
  React commits, and 2 to 2.7 times as long until the frame is drawn.
- **Against React Native Elements.** cpk-ui is slower in every mount column,
  by 10 to 47 percent, and in the theme switch (74 ms against 58 ms).
- **Against Tamagui.** cpk-ui is slower on the repeated mount of the list
  (101 ms against 85 ms) and on the theme switch (74 ms against 6.8 ms).
  cpk-ui re-renders every component that reads the theme.
- **Elements.** A cpk-ui button is 5 DOM elements, against 2 in the baseline
  and in gluestack-ui, 3 in Tamagui and 4 in React Native Paper and React
  Native Elements. More elements mean more style calculation and layout in
  the browser.

**Other things the tables show:**

- Only cpk-ui skips the unchanged buttons. Its `Button` is memoized, so 20
  re-renders of the parent cost 83 ms, less than one mount of the buttons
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
