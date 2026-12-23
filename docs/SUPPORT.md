# Supported versions

cpk-ui is tested on every pull request against each Expo SDK below. The check
installs the packed npm tarball into a fresh app on that SDK, typechecks it,
bundles it for the web with and without the kstyled Babel plugin, and drives
both bundles in a browser.

| Expo SDK | React Native | React |
| -------- | ------------ | ----- |
| 54       | 0.81         | 19.1  |
| 55       | 0.83         | 19.2  |
| 56       | 0.85         | 19.2  |
| 57       | 0.86         | 19.2  |
| 58       | 0.88         | 19.3  |

All of them need the New Architecture, with Reanimated 4 and FlashList 2
installed.

## Policy

- A new Expo SDK is added to the matrix when it is released.
- An SDK leaves the matrix, in a minor release, once Expo itself no longer
  supports it. The release notes say so.
- Versions outside the table may work, but they are not tested.

## What the matrix does not cover yet

The checks above run in a browser. On devices, CI covers one SDK, the one this
repository is on (58): every push to `main` drives the components that open in
a modal, follow a finger or measure the screen on an Android emulator and an
iOS simulator, in Expo Go. The older SDKs are not run on a device.

## Run it yourself

```bash
bun run build
bunx playwright install chromium
bun run consumer-smoke -- --expo 58
```
