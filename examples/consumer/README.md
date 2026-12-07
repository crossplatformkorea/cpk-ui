# Consumer fixture

A minimal Expo app that uses cpk-ui the way an application does: from the
packed npm tarball, never from `src`. `bun run consumer-smoke` copies this
folder outside the repository, installs the tarball built from `lib`, then
typechecks the app, exports a web bundle and drives it in a headless browser.
`--expo <sdk>` moves the copy to another Expo SDK first; CI runs every
supported SDK.

It is not a workspace member and has no lockfile on purpose: the install
resolves the same way a new project would.
