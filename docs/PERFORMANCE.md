# Performance

cpk-ui treats performance as a release property, not a list of hooks applied to
every component. Optimizations are kept when they remove measured work or make
render behavior more predictable without hiding stale-state bugs.

## Architecture

### Compile-time styling

cpk-ui 0.7.0 uses kstyled 0.4.1. Static template declarations are extracted by
the Babel plugin, while prop- and theme-dependent values remain small runtime
patches. Strict compiler mode is enabled in the repository so unsupported
templates fail CI.

### Stable interaction paths

Interactive components keep event handlers and animated values stable where it
prevents repeated subscriptions or allocation. Memoization is not applied
indiscriminately; simple values remain simple, and dependency arrays are tested
through controlled state transitions.

The components a screen renders many times, or that sit below a parent that
renders often, are memoized: `Accordion`, `Button`, `Calendar`, `Checkbox`,
`CustomPressable`, `EditText`, `Hr`, `IconButton`, `LoadingIndicator`,
`RadioButton`, `RadioGroup`, `Rating`, `SegmentedControl`,
`StatusBarBrightness`, `SwitchToggle` and `TimePicker`. Each skips a render
when its parent renders with the same props. A change of the theme, or of a
state the component keeps itself, still renders it. A new object or function
in a prop is another prop, so the skip needs stable values; Consumer Guidance
below says where that matters. A test checks that the package entry exports
the memoized component, and the `Button x200, same props` timing below
measures the skip.

### Providers that do not fan out

Every component reads the theme, so a provider that hands out a new object on
each of its own renders re-renders the whole app with it. `ThemeProvider` and
`CpkProvider` keep the theme, `media`, `changeThemeType`, `snackbar` and
`alertDialog` identical until their inputs change: the color scheme, the
custom theme's content (compared by value, so writing it inline is fine), or
a size class or orientation boundary being crossed. A window resized from 390
to 400 points changes nothing below the provider. The tests count the renders
of a memoized reader to keep it that way.

### Icon loading

The icon component creates its glyph map from the typed icon name list. The
IcoMoon `selection.json` file is no longer imported at runtime or copied into
the npm package. The font remains the source of the glyph data.

## Bundle cost

Measured by `bun run consumer-smoke`: the packed package is installed into a
fresh Expo app, the app is exported for the web, and the result is compared
with the same app without cpk-ui. The screen is a provider, a heading and a
button. Metro does not remove unused code by default, so the import style
decides what is bundled.

| Expo SDK | Everything `from 'cpk-ui'` | Subpath imports |
| -------- | -------------------------: | --------------: |
| 54       |                   1,787 kB |          340 kB |
| 55       |                   1,760 kB |          340 kB |
| 56       |                   1,762 kB |          339 kB |
| 57       |                   1,824 kB |          340 kB |
| 58       |                   1,754 kB |          345 kB |

Both columns are the same screen; only the import lines differ.

Where a root import goes (Expo SDK 54, minified, from the source map of a
root-import bundle that also has a checkbox and the Pretendard font names,
1,773 kB in all):

| Package                                      |   Size |
| -------------------------------------------- | -----: |
| react-native-reanimated                      | 633 kB |
| cpk-ui's own code, all 40 components         | 238 kB |
| react-native-web, the parts a bare app skips | 212 kB |
| react-native-gesture-handler                 | 202 kB |
| react-native-drax (bundled)                  | 103 kB |
| @shopify/flash-list                          |  80 kB |
| react-native-worklets                        |  58 kB |
| react-native-svg                             |  45 kB |
| smaller packages and module wrappers         | 202 kB |

The library's own code is an eighth of that. Most of the cost is the animation
and gesture libraries that `Calendar`, `PinchZoom`, `ReorderableList` and the
charts need. A screen that does not use them should not pay for them:

```tsx
import {Button} from 'cpk-ui/Button';
import {CpkProvider, useCPK} from 'cpk-ui/providers';
```

Every component module has such an entry (`RadioButton` comes with
`cpk-ui/RadioGroup`). With Expo's opt-in tree shaking
(`EXPO_UNSTABLE_TREE_SHAKING=1`) the root import shrinks as well.

`scripts/bundle-budget.json` holds a limit for both columns. The smoke test
fails on any supported SDK when a change passes one, so a new dependency in
a commonly imported module cannot slip in unnoticed. That is how the
provider's snackbar was found to load all of Reanimated for one
reduced-motion check, which cost 750 kB in every app.

## Compared with other libraries

[The benchmark](./BENCHMARK.md) builds the same three screens with cpk-ui and
with four other React Native component libraries, and measures bundle size,
mount time and update time for each. `bun run benchmark` reproduces it.

## Package Baseline

The release dry-runs of 0.7.0 and 1.0.0 are approximately:

| Metric           |  Before |  0.7.0 |  1.0.0 |
| ---------------- | ------: | -----: | -----: |
| npm tarball      |  5.5 MB | 3.9 MB | 4.2 MB |
| unpacked package | 13.1 MB | 6.8 MB | 8.1 MB |

1.0.0 has 40 component modules where 0.7.0 had 21.

The largest remaining published assets are the Pretendard font files and the
cpk icon font. Since 1.0.0 Pretendard is opt-in (`cpk-ui/fonts/pretendard`):
it stays in the npm package, but only an app that imports it bundles the
4.9 MB of font files.

## Render timings

`bun run perf:measure` mounts and updates the main components and times both
steps. It runs in the Jest environment of the tests, so the React Native
preset, the Reanimated mock and the kstyled compiler are the same. The
scenarios are in `perf/scenarios.tsx`. Each one is a tree the size of a busy
screen, imported from the package root the way an application imports it, and
one update of that tree.

| Scenario                    | Update                                 |   Mount |  Update |
| --------------------------- | -------------------------------------- | ------: | ------: |
| `Button x200`               | Every button becomes disabled          | 20.1 ms | 18.1 ms |
| `Button x200, theme change` | The theme changes from light to dark   | 20.0 ms | 19.3 ms |
| `Button x200, same props`   | The parent renders with the same props | 19.9 ms |  0.9 ms |
| `Typography x200`           | Every line gets another text           |  4.6 ms |  4.2 ms |
| `Checkbox x100`             | Every box becomes checked              | 28.0 ms | 21.4 ms |
| `EditText x100`             | Every field gets another value         | 10.8 ms | 10.3 ms |
| `IconButton x100`           | Every button becomes disabled          |  9.1 ms |  7.5 ms |
| `Chip x200`                 | Every chip becomes selected            | 13.3 ms | 12.7 ms |
| `Calendar month`            | Another day is selected                | 12.6 ms |  1.1 ms |
| `SegmentedControl x50`      | Every control selects the next segment | 26.0 ms | 25.1 ms |
| `Tabs x50`                  | Every row selects the next tab         | 14.7 ms | 16.1 ms |
| `Accordion, 30 sections`    | The first section opens                |  5.4 ms |  4.7 ms |
| `Select x100`               | Every field gets another value         | 14.7 ms | 13.3 ms |

The numbers are the fastest of 40 measured rounds on 2026-12-08, on a desktop
computer with an Apple M4 processor and Node 22.

### How a run measures

A round runs every scenario once: it renders the tree, applies the update and
unmounts. The first 10 rounds warm up and are not counted. The next 40 are
measured, with real timers and the `performance.now()` clock of Node. The run
prints the fastest round, the quartiles and the median of every timing.

| Variable        | Effect                                                |
| --------------- | ----------------------------------------------------- |
| `PERF_OUTPUT`   | Also writes the result to this file as JSON           |
| `PERF_WARMUP`   | The number of warm-up rounds                          |
| `PERF_RUNS`     | The number of measured rounds                         |
| `PERF_SCENARIO` | Runs only the scenarios whose name contains this text |

The fastest round is the number to compare. Other work on the machine only
makes a round slower, so the median moves with the load and the fastest round
does not. In three runs of the same code, on a machine that was also doing
other work, the fastest round of every timing stayed within 9 percent. The
median of a timing of a few milliseconds moved by up to 33 percent.

### Comparing two branches

Measure both branches on the same machine, then compare the two results:

```bash
git switch main
PERF_OUTPUT=~/perf/base.json bun run perf:measure
git switch my-change
PERF_OUTPUT=~/perf/head.json bun run perf:measure
bun run perf:compare -- --base ~/perf/base.json --head ~/perf/head.json
```

`perf:compare` prints every timing of both sides with the ratio between them.
It exits with 1 when a timing of head is more than 1.5 times the timing of
base and more than 2 ms above it. The second condition keeps a timing of a
millisecond or two from failing on noise. `--threshold` and `--floor` change
the two limits, and `--stat median` compares the medians. `--base` and
`--head` can be repeated. The fastest round over all files of a side counts.

### In CI

`.github/workflows/performance.yml` runs on every pull request. Shared runners
differ in speed from one job to the next, so a limit in milliseconds means
nothing there. The job checks out the pull request and its base commit side by
side on one runner, measures base, head, base and head again, and compares the
two sides by ratio. The table is in the summary of the job.

Each side runs its own copy of the scenarios. A scenario that only one side
has is listed and not judged, so give a scenario a new name when its tree or
its update changes. When the base commit is older than the measurement, the
job measures the pull request alone and passes.

### Limits

- The test renderer of Jest runs React and the JavaScript of the components.
  It creates no native views, lays nothing out and draws nothing. A change
  that makes native drawing slower does not show.
- Reanimated and Gesture Handler are mocks, as they are in the tests.
- React runs in development mode under Jest, which is slower than a release
  build. The numbers compare two commits. They are not what a device shows.
- A regression below the threshold passes. The check is for a render that
  became much more expensive, such as a memoization that stopped working.

## Validation

Run the same checks used by the release workflow:

```bash
bun run test:all
bun run build
bun run e2e-smoke
bun run storybook:build
bun run pack:dry
bun run perf:measure
```

`pack:dry` is the authoritative package-size check because it measures the
exact `lib` contents sent to npm. Storybook asset warnings are tracked
separately because demo images are not part of the npm package.

## Consumer Guidance

- Keep `kstyled` and `babel-plugin-kstyled` on the same version.
- Enable `strict: true` in CI.
- Pass stable object and callback props to components rendered in long lists.
- Use transient `$props` for style-only values in custom kstyled components.
- Profile production builds on the target platform before adding memoization.
