# Installation

cpk-ui runs in Expo and React Native CLI apps on iOS, Android and the web. It
needs React 19, React Native on the New Architecture, Reanimated 4 and
FlashList 2. The tested range is in
[supported versions](../SUPPORT.md).

1.0.0 is in alpha, and this guide describes it: install `cpk-ui@alpha`. Plain
`cpk-ui` installs 0.9.4 until 1.0.0 is published.

## Expo

Install the package with its peers. `expo install` picks the version of each
peer that matches your SDK.

```bash
npx expo install cpk-ui@alpha kstyled @expo/vector-icons react-native-gesture-handler react-native-svg react-native-reanimated react-native-worklets @shopify/flash-list expo-haptics expo-font react-native-safe-area-context
```

Expo SDK 58 no longer installs `@expo/vector-icons` for you, so keep it in the
command.

## React Native CLI

Install Expo modules first, then the same packages:

```bash
npx install-expo-modules@latest
bun add cpk-ui@alpha kstyled @expo/vector-icons react-native-gesture-handler react-native-svg react-native-reanimated react-native-worklets @shopify/flash-list expo-haptics expo-font react-native-safe-area-context
```

## What each peer is for

| Package                                            | Used by                                                                  |
| -------------------------------------------------- | ------------------------------------------------------------------------ |
| `kstyled`                                          | Every component: the styles are written with it                          |
| `@expo/vector-icons`, `expo-font`                  | `Icon`, and loading the icon font and your text font                     |
| `react-native-reanimated`, `react-native-worklets` | Animated components such as `Calendar`, `Accordion` and `ParallaxHeader` |
| `react-native-gesture-handler`                     | `Calendar`, `PinchZoom` and `ReorderableList`                            |
| `react-native-svg`                                 | `DonutChart` and `LineChart`                                             |
| `@shopify/flash-list`                              | `ReorderableList`                                                        |
| `expo-haptics`                                     | Press feedback on `Button` and `IconButton`                              |
| `react-native-safe-area-context`                   | The provider, `BottomSheet` and `Snackbar`, to stay clear of the insets  |

## Wrap the app

`CpkProvider` supplies the theme, loads the fonts and hosts the snackbar and
the alert dialog. Put it once at the root.

```tsx
import {CpkProvider} from 'cpk-ui';
import {GestureHandlerRootView} from 'react-native-gesture-handler';

export default function Root() {
  return (
    <GestureHandlerRootView style={{flex: 1}}>
      <CpkProvider>
        <App />
      </CpkProvider>
    </GestureHandlerRootView>
  );
}
```

`GestureHandlerRootView` is required by `Calendar`, `PinchZoom` and
`ReorderableList`. Gesture Handler 3 throws in development when one of them
renders without it.

## Compile the styles at build time

This step is optional. Without it kstyled parses the styles at runtime and
logs a development warning; the components render the same either way.

```bash
bun add --dev babel-plugin-kstyled
```

```js
// babel.config.js
module.exports = {
  presets: ['babel-preset-expo'],
  plugins: [
    ['babel-plugin-kstyled', {strict: true}],
    'react-native-reanimated/plugin',
  ],
};
```

Put kstyled first and Reanimated last, and keep `kstyled` and
`babel-plugin-kstyled` on the same version.

## Check the setup

Render one component. If the button appears and the snackbar opens, the
provider, the styles and the icon font all work.

```tsx
import {Button, useCPK} from 'cpk-ui';

function App() {
  const {snackbar} = useCPK();

  return <Button text="Save" onPress={() => snackbar.open({text: 'Saved'})} />;
}
```

A complete app with this setup is in
[examples/consumer](../../examples/consumer). Every pull request installs the
packed package into a copy of it, on each supported Expo SDK.

## Troubleshooting

| What you see                                                    | Cause and fix                                                                                                                         |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| A development warning that kstyled is parsing styles at runtime | The Babel plugin is not set up. Add it as above, or leave it: the components render the same.                                         |
| An error that a gesture detector has no root view               | Add `GestureHandlerRootView` above `CpkProvider`.                                                                                     |
| The bundler cannot resolve `@expo/vector-icons` on Expo SDK 58  | The SDK no longer installs it. Add it with `npx expo install @expo/vector-icons`.                                                     |
| The first screen appears late, in the platform font             | The text font did not load within `fontLoadTimeout`. Handle `onFontError` on `CpkProvider` and check that the font files are bundled. |
