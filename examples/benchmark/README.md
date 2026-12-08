# Benchmark app

The same three screens, written once with cpk-ui, once with each of four
other React Native component libraries, and once with React Native's own
components. `bun run benchmark` copies this folder outside the repository,
installs the packed cpk-ui tarball, exports one production web build for each
implementation and measures them. The method and the results are in
[docs/BENCHMARK.md](../../docs/BENCHMARK.md).

| File                      | What it is                                     |
| ------------------------- | ---------------------------------------------- |
| `App.tsx`                 | The harness: mounts a screen and times it      |
| `src/screens.ts`          | The counts, the labels and the shared layout   |
| `src/useForm.ts`          | The state of the form screen                   |
| `src/impls/plain.tsx`     | The baseline: `Pressable`, `Text`, `TextInput` |
| `src/impls/cpk-ui.tsx`    | cpk-ui, from subpath imports                   |
| `src/impls/paper.tsx`     | react-native-paper                             |
| `src/impls/rneui.tsx`     | React Native Elements (`@rneui/themed`)        |
| `src/impls/tamagui.tsx`   | Tamagui, with `tamagui.config.ts`              |
| `src/impls/gluestack.tsx` | gluestack-ui v1 (`@gluestack-ui/themed`)       |

The environment variable `BENCH_IMPL` names the file of `src/impls` to build.
`metro.config.js` resolves the import of `bench-implementation` in `App.tsx`
to that file, so a build contains one library. `babel.config.js` adds the
Babel plugin that library documents, and no other.

To add a library, write `src/impls/<name>.tsx` with the same screens and the
same counts, add its packages to `package.json` here, and add the name to
`IMPLEMENTATIONS` in `scripts/benchmark-libraries.js`.

Like the consumer fixture, this app is not a workspace member and has no
lockfile. It runs on the web only: the harness uses `flushSync` from
`react-dom`.
