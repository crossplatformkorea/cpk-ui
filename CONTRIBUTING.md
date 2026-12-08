## Contribution Guide

> [ui.crossplatformkorea.com](https://ui.crossplatformkorea.com)

> To contribute to this repository, you should have a basic understanding of the following technologies (expertise is not required):

1. [React Native](https://reactnative.dev)
2. [Expo](https://expo.io)
3. [vscode](https://code.visualstudio.com)
   - We use `vscode` as our IDE. Please install the `eslint` plugin.
4. [kstyled](https://crossplatformkorea.github.io/kstyled)

### Things to Keep in Mind

> Components exported from `src` are compiled into the `lib` npm package.
> Every public component needs regression tests and colocated Storybook stories.
> Run the component and story coverage checks before opening a pull request.

## How to Contribute

### Installation

1. Fork this project.

   - It is recommended to keep the `main` branch of your fork updated with the upstream repository.
   - Configure [Syncing a Fork](https://help.github.com/articles/configuring-a-remote-for-a-fork/):
     - `git remote add upstream https://github.com/crossplatformkorea/cpk-ui`
     - Verify with `git remote -v`
   - Fetch branches from the upstream repository: `git fetch upstream`
   - Create a new branch before submitting a PR: `git checkout -b [feature_name]`
     - Before pushing the PR, fetch updates from the `main` branch: `git fetch upstream` and rebase: `git rebase main`
     - Check your status with: `git log --decorate --oneline --all --graph`

2. Clone your forked repository:
   ```
   git clone https://github.com/<your-github-username>/cpk-ui.git
   ```
3. Install dependencies:
   ```bash
   bun install --frozen-lockfile
   ```

4. Run the project:

   1. **Start Metro Bundler**
      ```bash
      bun run start
      ```

   2. **Run on iOS / Android / Web**
      ```bash
      bun run ios
      bun run android
      bun run web
      ```

      > If you encounter the error `We ran "xcodebuild" command but it exited with error code 65` on your first run, follow [this guide](https://github.com/facebook/react-native/issues/24450#issuecomment-516760157) to install [CocoaPods](https://cocoapods.org).

5. Configure linting correctly in [vscode](https://code.visualstudio.com):

   - Example vscode [setting.json](https://gist.github.com/hyochan/815e9040593180c4725d7694d863e5a1)

6. Run `bun run test:all` before pushing. Use `bun run storybook:web` for
   interactive component review and `bun run build` to verify package output.

7. A component that opens in a modal, follows a finger or measures the screen
   also needs a look on a device: Jest does not run React Native's native
   layout, touch handling or windows. With `bun run storybook` running and
   Expo Go on a simulator or an emulator:

   ```bash
   bun run build-storybook          # the story index the audits read
   bun run storybook:audit:ios      # renders every story, fails on errors
   bun run storybook:audit:android
   bun run e2e:ios                  # uses the interactive ones, with Maestro
   bun run e2e:android
   ```

   `bash scripts/native-e2e.sh android` (or `ios`) does the whole run on a
   booted emulator or simulator: it starts the on-device Storybook in Expo Go
   and runs the flow. The `Native end-to-end` workflow runs it on both
   platforms for every commit on main and for pull requests that change the
   flow.

8. Every pull request is checked for visual changes on the web. The
   `Visual regression` workflow builds the Storybook of the pull request and
   of its base on the same runner, screenshots every story of both in the
   light and the dark theme, and fails when a story differs. Rendering differs
   between machines, so no screenshot is kept in the repository. The job
   summary lists the changed stories, and the `visual-report` artifact holds
   `base.png`, `head.png` and `diff.png` for each of them.

   An intended visual change needs the `🎨 design` label on the pull request.
   With the label the job still writes the report, and passes.

   To run the comparison locally, build the Storybook of both commits and
   pass the two directories:

   ```bash
   bunx playwright install chromium   # once
   bun run storybook:build            # on the base, for example main
   mv doc-build ../doc-build-base
   bun run storybook:build            # on your branch
   bun run visual:check -- --base ../doc-build-base --head doc-build --out ../visual-report
   ```

   `--story <id-substring>` limits the run to the stories you are working on.

---

### Commit Messages

Use Angular Conventional Commits: `<type>(<scope>): <subject>`.

- Use `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, or `chore`.
- Write an imperative, lowercase subject without a trailing period.
- Add a body when the reason or migration impact is not clear from the diff.

Example: `fix(button): preserve native press state`

---

### Coding Guidelines

Follow [hyochan/style-guide](https://github.com/hyochan/style-guide).

1. **Do not expose individual style attributes as props**.

   **Recommended**:
   ```tsx
   <Button textStyle={textStyle} />
   ```

   **Not Recommended**:
   ```tsx
   <Button textColor={textColor} />
   ```

   Exposing single style attributes leads to cluttered and unmaintainable components.

2. **Expose all style props in a `styles` object and use `style` for the parent component’s style**:
   ```tsx
   type Styles = {
     container?: StyleProp<ViewStyle>;
     text?: StyleProp<TextStyle>;
     disabledButton?: StyleProp<ViewStyle>;
     disabledText?: StyleProp<TextStyle>;
     hovered?: StyleProp<ViewStyle>;
   };
   ```

3. **Provide `React elements` for greater flexibility in components**:
   ```tsx
   <Checkbox
     startElement={<StyledText>Checkbox Example</StyledText>}
   />
   ```

4. **Keep components compact and expose extensibility with `render` functions**:
   ```tsx
   renderTitle={(item) => <Title>{item}</Title>}
   ```

5. **Provide default colors for each theme (`light` and `dark`)**:
   ```tsx
   color: ${({theme}) => theme.textContrast};
   ```

---

### Documenting a Component

The page of a component on the documentation site is built from its source and
its story file. `bun run test:all` fails when a part is missing.

1. **Every prop has a comment.** The props table prints the JSDoc comment above
   each prop, and an editor shows it on hover. Say what the prop does for the
   person using the screen, not its type, in one or two sentences. Fields of
   exported object types (the options of `snackbar.open()`, one item of a
   list) need a comment for the same reason.

   ```tsx
   /** Dims the field and stops the list from opening. */
   disabled?: boolean;
   ```

2. **`styles` names its parts.** The table shows only the name of the type, so
   the comment on `styles` lists every part in backticks, and each part has
   its own comment.

3. **`<Name>.example.tsx` is the usage example.** It is one small, complete
   screen: a default-exported function with a name that says what it is, state
   where the component needs it, and nothing from Storybook. Import the public
   names by name from their files; the page prints the same source with those
   imports replaced by one import from `cpk-ui`. Jest renders every example.

4. **The first story is `Usage`** and renders that example. The next story is
   the one the props table controls, so it must respond to `args`.

5. **Every story has a comment above it** that says what it shows and when an
   application would want it. The page prints the comment above the story.

   ```tsx
   /** The field as it is empty, filled, in error and disabled. */
   export const States: Story = {
   ```

6. **`parameters.docs.accessibility` says what the component does for
   assistive technology**, as a Markdown list: its role, where its name comes
   from, the states it reports, the keys it answers on the web, its touch
   target, and what the application has to supply. Write only what the code
   does.

### Naming Conventions

- **testID**: Use `kebab-case` (e.g., `testID="my-test-id"`)
- **Class names**: Use `PascalCase`
- **Enums**: Use `PascalCase`
- **Constants**: Use `UPPER_SNAKE_CASE`
- **Variables and functions**: Use `camelCase`
- **Asset file names**: Use `lower_snake_case`

**Do not modify unrelated code to match these conventions.**

By following these conventions, we ensure a consistent and maintainable codebase.
