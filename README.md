# cpk-ui

[![npm version](https://img.shields.io/npm/v/cpk-ui.svg?style=flat-square)](https://www.npmjs.com/package/cpk-ui)
[![CI](https://github.com/crossplatformkorea/cpk-ui/actions/workflows/ci.yml/badge.svg)](https://github.com/crossplatformkorea/cpk-ui/actions/workflows/ci.yml)
[![Storybook](https://img.shields.io/badge/storybook-live-ff4785?style=flat-square)](https://ui.crossplatformkorea.com)
[![license](https://img.shields.io/npm/l/cpk-ui.svg?style=flat-square)](https://github.com/crossplatformkorea/cpk-ui/blob/main/LICENSE)

React Native components with one API across iOS, Android and web: buttons,
inputs and dialogs, and also the larger pieces apps usually build themselves,
such as a calendar, charts and a reorderable list. Styles are written with
[kstyled](https://crossplatformkorea.github.io/kstyled) and can be compiled at
build time. Light and dark themes are built in.

Try every component in the [live Storybook](https://ui.crossplatformkorea.com).

## Philosophy

cpk-ui aims to provide user-friendly, lightweight and adaptable UI components.
Three things hold for every one of them:

- **The basics, done once.** The components every app needs, with one API on
  iOS, Android and the web. The defaults are neutral, so they sit under any
  brand.
- **Yours to theme.** Every color is a token, in a light and a dark theme.
  Change a token and every component follows; change one part of one
  component with `styles`.
- **Responsive by default.** The provider reports the size class of the
  window, mobile-first or desktop-first, and components and your screens read
  the same flags.

## Quick start

In an Expo app, install the package and its peers:

1.0.0 is in alpha and this README describes it: install `cpk-ui@alpha`.
Plain `cpk-ui` installs 0.9.4 until 1.0.0 is published.

```bash
npx expo install cpk-ui@alpha kstyled @expo/vector-icons react-native-gesture-handler react-native-svg react-native-reanimated react-native-worklets @shopify/flash-list expo-haptics expo-font react-native-safe-area-context
```

[`examples/consumer`](https://github.com/crossplatformkorea/cpk-ui/tree/main/examples/consumer)
is a complete Expo app set up this way; every pull request installs the packed
package into it on each supported Expo SDK. Copy it to start from a working
setup, and add the package itself, which the test installs from its own
build: `npx expo install cpk-ui@alpha`.

Wrap the app once and use a component:

```tsx
import {Button, CpkProvider, useCPK} from 'cpk-ui';

export default function Root() {
  return (
    <CpkProvider>
      <App />
    </CpkProvider>
  );
}

function App() {
  const {snackbar} = useCPK();

  return <Button text="Save" onPress={() => snackbar.open({text: 'Saved'})} />;
}
```

That is all a first screen needs. `Calendar`, `PinchZoom` and
`ReorderableList` also handle gestures: Gesture Handler 3 needs a
`GestureHandlerRootView` above them, and throws in development without one.

```tsx
import {GestureHandlerRootView} from 'react-native-gesture-handler';

<GestureHandlerRootView style={{flex: 1}}>
  <CpkProvider>
    <App />
  </CpkProvider>
</GestureHandlerRootView>;
```

## Compile styles at build time (recommended)

Without any Babel setup, kstyled parses the styles at runtime and logs a
development warning. Add its Babel plugin to compile them at build time
instead. The components render the same either way.

```bash
bun add --dev babel-plugin-kstyled
```

```js title="babel.config.js"
module.exports = {
  presets: ['babel-preset-expo'],
  plugins: [
    ['babel-plugin-kstyled', {strict: true}],
    'react-native-reanimated/plugin',
  ],
};
```

Put kstyled before plugins that must run last, and keep `kstyled` and
`babel-plugin-kstyled` on the same version. `cpk-ui` 1.0 pairs with
`kstyled@0.4.1`.

## Bundle size

Importing from `cpk-ui` brings in every component, and with them Reanimated,
Gesture Handler, FlashList and SVG, unless your bundler removes unused code.
Every component also has its own entry, so you can import only what a screen
uses:

```tsx
import {Button} from 'cpk-ui/Button';
import {CpkProvider, useCPK} from 'cpk-ui/providers';
```

Measured on a web export of the same screen (a provider, a heading and a
button) with Expo SDK 54, against the app without cpk-ui:

| Import                                       | Added to the bundle |
| -------------------------------------------- | ------------------: |
| everything `from 'cpk-ui'`                   |            1,787 kB |
| `cpk-ui/Button`, `/Typography`, `/providers` |              340 kB |

Both numbers are checked on every pull request against
`scripts/bundle-budget.json`.

## Fonts

Text uses the platform font unless you pass a `font`:

```tsx
import {CpkProvider} from 'cpk-ui';
import {pretendard} from 'cpk-ui/fonts/pretendard';

<CpkProvider font={pretendard}>
```

`pretendard` (Latin and Hangul, three weights, about 4.9 MB) is only added to
an app that imports it. Any `{files, families}` object works for your own
font; `families` names the entry of `files` to use for `normal`, `bold` and
`thin` text.

The provider mounts its children once the fonts load, so text never flashes in
the fallback font. If the fonts fail, or have not loaded within
`fontLoadTimeout` (default `10000` ms; `Infinity` waits for the load to
settle), it mounts the children with the platform font and passes the error
(a `FontLoadTimeoutError` for the timeout) to `onFontError`. `assetLoaded`
from `useCPK()` stays `false` in that case, so do not gate rendering on it.

## Theming

`CpkProvider` follows the system color scheme. Pass your own tokens for either
scheme, and read the current theme anywhere:

```tsx
<CpkProvider
  themeConfig={{
    customTheme: {
      light: {role: {primary: '#2563EB'}},
      dark: {role: {primary: '#60A5FA'}},
    },
  }}
>
```

```tsx
const {theme, themeType, changeThemeType, media} = useCPK();
```

`media` reports `isPortrait`, `isMobile`, `isTablet` and `isDesktop` for the
current window. Every token and its default is in the
[theming guide](https://github.com/crossplatformkorea/cpk-ui/blob/main/docs/guides/theming.md).

## Components

| Area             | Components                                                                                                                                      |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Actions          | Button, CustomPressable, Fab, IconButton                                                                                                        |
| Inputs           | Calendar, Checkbox, Chip, ColorIconPicker, EditText, OptionList, RadioGroup, Rating, SegmentedControl, Select, Slider, SwitchToggle, TimePicker |
| Feedback         | AlertDialog, BottomSheet, ErrorBoundary, LoadingIndicator, Menu, ProgressBar, SelectionFeedback, Skeleton, Snackbar, Tooltip                    |
| Display          | Accordion, Avatar, Badge, Card, Hr, Icon, PageIndicator, ParallaxHeader, ReorderableList, Tabs, Typography                                      |
| Charts           | DonutChart, LineChart                                                                                                                           |
| Media and system | PinchZoom, StatusBarBrightness                                                                                                                  |

Each public component has automated tests and Storybook coverage for its main
states. Use the [live Storybook](https://ui.crossplatformkorea.com) to inspect
controls, responsive behavior, accessibility results, and source examples.

## React Native CLI

Install Expo modules first, then the same packages:

```bash
npx install-expo-modules@latest
bun add cpk-ui@alpha kstyled @expo/vector-icons react-native-gesture-handler react-native-svg react-native-reanimated react-native-worklets @shopify/flash-list expo-haptics expo-font react-native-safe-area-context
```

## Compatibility

cpk-ui needs React 19, React Native on the New Architecture, and Reanimated 4.
Every pull request is tested against Expo SDK 54 to 58 (React Native 0.81 to
0.88): the packed package is installed into a fresh app on each SDK, bundled
and driven in a browser. See [supported versions](https://github.com/crossplatformkorea/cpk-ui/blob/main/docs/SUPPORT.md).

Expo SDK 58 no longer installs `@expo/vector-icons` for you, so keep it in the
install command.

## Guides

The [documentation site](https://ui.crossplatformkorea.com) has a page for
every component, with the import, a complete example, the accessibility notes
and every prop, and these guides:

- [Installation](https://github.com/crossplatformkorea/cpk-ui/blob/main/docs/guides/installation.md)
- [Usage](https://github.com/crossplatformkorea/cpk-ui/blob/main/docs/guides/usage.md)
- [Customizing a component](https://github.com/crossplatformkorea/cpk-ui/blob/main/docs/guides/customization.md)
- [Theming](https://github.com/crossplatformkorea/cpk-ui/blob/main/docs/guides/theming.md)
- [Responsive layout](https://github.com/crossplatformkorea/cpk-ui/blob/main/docs/guides/responsive.md)
- [Accessibility](https://github.com/crossplatformkorea/cpk-ui/blob/main/docs/guides/accessibility.md)
- [ReorderableList](https://github.com/crossplatformkorea/cpk-ui/blob/main/docs/guides/reorderable-list.md)
- [AlertDialog: custom slots](https://github.com/crossplatformkorea/cpk-ui/blob/main/docs/guides/alert-dialog.md)
- [Migrating from 0.9 to 1.0](https://github.com/crossplatformkorea/cpk-ui/blob/main/docs/guides/migrating-to-1.0.md)
- [Supported versions](https://github.com/crossplatformkorea/cpk-ui/blob/main/docs/SUPPORT.md)
- [Versioning](https://github.com/crossplatformkorea/cpk-ui/blob/main/docs/VERSIONING.md)
- [Performance](https://github.com/crossplatformkorea/cpk-ui/blob/main/docs/PERFORMANCE.md), with the bundle measurements
- [Benchmark](https://github.com/crossplatformkorea/cpk-ui/blob/main/docs/BENCHMARK.md), against other component libraries
- [Changelog](https://github.com/crossplatformkorea/cpk-ui/blob/main/CHANGELOG.md)
- Release notes: [0.8.0](https://github.com/crossplatformkorea/cpk-ui/blob/main/docs/releases/0.8.0.md), [0.7 engineering notes](https://github.com/crossplatformkorea/cpk-ui/blob/main/docs/blog/2026-07-11-cpk-ui-0.7.0.md)
- [Roadmap to 1.0.0](https://github.com/crossplatformkorea/cpk-ui/issues/47)

## Contributing

See [CONTRIBUTING.md](https://github.com/crossplatformkorea/cpk-ui/blob/main/CONTRIBUTING.md). Before opening a pull request, run:

```bash
bun run test:all
bun run build
bun run e2e-smoke
bun run consumer-smoke
bun run storybook:build
```

`consumer-smoke` needs a browser once: `bunx playwright install chromium`.
After `storybook:build`, `node scripts/a11y-audit.js` checks every story with
axe-core in both themes. A pull request is also compared with its base, story by
story, for visual changes; an intended change needs the `🎨 design` label.

Releases are published only from the main-branch GitHub Actions workflow, with
npm provenance; local publishing is rejected.

## License

MIT
