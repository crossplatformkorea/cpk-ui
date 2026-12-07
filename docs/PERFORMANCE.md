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
| 54       |                   1,769 kB |          337 kB |
| 55       |                   1,744 kB |          336 kB |
| 56       |                   1,742 kB |          338 kB |
| 57       |                   1,806 kB |          338 kB |
| 58       |                   1,736 kB |          342 kB |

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

## Package Baseline

The 0.7.0 release dry-run is approximately:

| Metric           |  Before |  0.7.0 |
| ---------------- | ------: | -----: |
| npm tarball      |  5.5 MB | 3.9 MB |
| unpacked package | 13.1 MB | 6.8 MB |

The largest remaining published assets are the Pretendard font files and the
cpk icon font. Since 1.0.0 Pretendard is opt-in (`cpk-ui/fonts/pretendard`):
it stays in the npm package, but only an app that imports it bundles the
4.9 MB of font files.

## Validation

Run the same checks used by the release workflow:

```bash
bun run test:all
bun run build
bun run e2e-smoke
bun run storybook:build
bun run pack:dry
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
