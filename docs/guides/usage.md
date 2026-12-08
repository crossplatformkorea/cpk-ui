# Usage

This page covers what every screen built with cpk-ui uses: the provider,
imports, the theme and the two overlays the provider hosts. Each component has
its own page with a complete example.

## The provider

`CpkProvider` goes once at the root of the app. It supplies the light or dark
theme, loads the icon font and your text font, and hosts the snackbar and the
alert dialog.

```tsx
import {CpkProvider} from 'cpk-ui';

export default function Root() {
  return (
    <CpkProvider>
      <App />
    </CpkProvider>
  );
}
```

`useCPK()` reads everything the provider holds:

```tsx
const {theme, themeType, changeThemeType, media, snackbar, alertDialog} =
  useCPK();
```

| Value                          | What it is                                                                          |
| ------------------------------ | ----------------------------------------------------------------------------------- |
| `theme`                        | The color tokens of the current theme. See [theming](./theming.md).                 |
| `themeType`, `changeThemeType` | `'light'` or `'dark'`, and a function that toggles it or sets one.                  |
| `media`                        | `isPortrait`, `isMobile`, `isTablet` and `isDesktop` for the current window.        |
| `snackbar`, `alertDialog`      | `open()` and `close()` for the two overlays the provider hosts.                     |
| `assetLoaded`                  | Whether the fonts finished loading. It stays `false` when they failed or timed out. |

## Imports

Everything is a named export of the package:

```tsx
import {Button, EditText, Typography} from 'cpk-ui';
```

Each component also has its own entry point, which loads that component alone:

```tsx
import {Button} from 'cpk-ui/Button';
import {CpkProvider, useCPK} from 'cpk-ui/providers';
```

Use the second form where the bundler does not remove unused exports, which is
how Metro bundles by default. [Performance](../PERFORMANCE.md) has the
measured difference.

## Types

A component exports the type of its props as `<Name>Props`, and the types of
the values it takes, for example one option of a `Select`:

```tsx
import type {ButtonProps, SelectItem} from 'cpk-ui';

const countries: SelectItem<string>[] = [{value: 'kr', text: 'South Korea'}];

function SaveButton(props: Omit<ButtonProps, 'text'>) {
  return <Button {...props} text="Save" />;
}
```

## Light and dark

The provider follows the system color scheme. To start in one theme, or to
switch from a setting in your app:

```tsx
<CpkProvider themeConfig={{initialThemeType: 'dark'}}>
```

```tsx
const {changeThemeType} = useCPK();

changeThemeType(); // toggles
changeThemeType('light'); // sets one
```

Changing the tokens themselves is covered in [theming](./theming.md).

## Fonts

Text uses the platform font unless the provider gets a `font`:

```tsx
import {CpkProvider} from 'cpk-ui';
import {pretendard} from 'cpk-ui/fonts/pretendard';

<CpkProvider font={pretendard}>
```

`pretendard` covers Latin and Hangul in three weights, about 4.9 MB, and is
only added to an app that imports it. Your own font is any `{files, families}`
object: `families` names the entry of `files` to use for `normal`, `bold` and
`thin` text.

The provider mounts its children once the fonts load, so text never flashes in
a fallback font. If they fail, or take longer than `fontLoadTimeout` (10
seconds by default), it mounts the children in the platform font and passes
the error to `onFontError`.

## Snackbar and alert dialog

These two are opened from anywhere under the provider, without rendering
anything yourself:

```tsx
const {alertDialog, snackbar} = useCPK();

alertDialog.open({
  title: 'Delete this draft?',
  body: 'This cannot be undone.',
  actions: [
    <Button
      key="cancel"
      text="Cancel"
      type="text"
      onPress={() => alertDialog.close()}
    />,
    <Button
      key="delete"
      color="danger"
      text="Delete"
      onPress={() => {
        alertDialog.close();
        snackbar.open({text: 'Draft deleted'});
      }}
    />,
  ],
});
```

## Responsive layout

`media` changes only when the window crosses a breakpoint or turns, so a
component that reads it does not render again on every resize.

```tsx
const {media} = useCPK();

return <View style={{flexDirection: media.isTablet ? 'row' : 'column'}} />;
```

The breakpoints, and the desktop-first mode, are in
[responsive layout](./responsive.md).
