# Versioning

From 1.0.0, cpk-ui follows [semantic versioning](https://semver.org).

| Release | What it may contain                                                |
| ------- | ------------------------------------------------------------------ |
| Patch   | Bug fixes. No new API, nothing removed                             |
| Minor   | New components, props and exports. Deprecations. See the two notes |
| Major   | Removals, renames, and changed defaults or behavior                |

Two things a minor release may do that are worth knowing:

- **Drop an Expo SDK** that Expo itself no longer supports. See
  [supported versions](./SUPPORT.md).
- **Fix a visual or accessibility defect**, even when the fix changes pixels or
  what a screen reader says. A correct checked state or a valid ARIA attribute
  is a fix, not a breaking change.

## What the public API is

- Everything exported from `cpk-ui`. The list is recorded in
  `scripts/public-api.json`, and a change to it fails CI until the record is
  updated in the same pull request.
- The documented props of each component, and their defaults.
- The import paths listed under `exports` in the package manifest: one per
  component module, such as `cpk-ui/Button` (`RadioButton` comes from
  `cpk-ui/RadioGroup`), plus `cpk-ui/providers`, `cpk-ui/hooks`,
  `cpk-ui/utils`, `cpk-ui/types` and `cpk-ui/fonts/pretendard`.
- The names and meaning of the theme tokens in the
  [theming guide](./guides/theming.md). Their default values may be tuned in a
  minor release, for example for contrast.
- The default `testID` of each component.

Not public, and free to change in any release: other paths inside the package
(such as `cpk-ui/components/...` and the `utils` files next to components), the
internal structure and class names a component renders, and anything marked
`@internal`.

## Deprecation

Something that will be removed is first marked `@deprecated` in a minor
release, with its replacement in the note and in the changelog. It keeps
working until the next major release at the earliest.

## Releases

Releases are published only from the `main` branch by the publish workflow,
with npm provenance. Every change is listed in the
[changelog](../CHANGELOG.md). Prereleases are versions ending in `-alpha.N`
or `-beta.N`, published under the `alpha` or `beta` tag on npm and never
under `latest`.
