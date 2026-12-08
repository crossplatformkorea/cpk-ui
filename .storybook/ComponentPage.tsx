import React, {Fragment, useContext, type ReactElement} from 'react';
import {
  Canvas,
  Controls,
  Description,
  DocsContext,
  Heading,
  Markdown,
  Source,
  Subheading,
  Title,
} from '@storybook/addon-docs/blocks';

import manifest from '../lib/package.json';
import publicApi from '../scripts/public-api.json';
import {pageLink} from '../src/docs/onSite';

/** The printed source of every `*.example.tsx`; see scripts/example-source.js. */
declare const __CPK_EXAMPLE_SOURCES__: Record<string, string>;

const USAGE = 'Usage';
const PERFORMANCE_GUIDE = pageLink('Guides/Performance');

function importSource(name: string): string | undefined {
  if (!publicApi.values.includes(name)) return undefined;

  const fromRoot = `import {${name}} from 'cpk-ui';`;

  return `./${name}` in manifest.exports
    ? `${fromRoot}\n// or\nimport {${name}} from 'cpk-ui/${name}';`
    : fromRoot;
}

function exampleSource(storyFile: unknown): string | undefined {
  if (typeof storyFile !== 'string') return undefined;

  return __CPK_EXAMPLE_SOURCES__[
    storyFile.replace(/^\.\//, '').replace(/\.stories\.tsx$/, '.example.tsx')
  ];
}

/**
 * The page of one component, in the order a reader needs it: what it is, how
 * to import it, a complete example to copy, its variants, what it does for
 * assistive technology, then every prop.
 *
 * The parts come from the story file: `parameters.docs.description.component`,
 * the `Usage` story with the `*.example.tsx` beside it, the comment above each
 * story, and `parameters.docs.accessibility`.
 */
export function ComponentPage(): ReactElement {
  const stories = useContext(DocsContext)
    .componentStories()
    .filter((story) => story.tags.includes('autodocs'));
  const usage = stories.find((story) => story.name === USAGE);
  const [first, ...rest] = stories.filter((story) => story !== usage);
  const {component, parameters, title} = first ?? usage ?? {};
  const imports = importSource(title?.split('/').pop() ?? '');
  const source = exampleSource(parameters?.fileName);
  const accessibility: unknown = parameters?.docs?.accessibility;
  // A page of stories that document no component, such as the color tokens,
  // has no props: all of its stories are examples.
  const examples = component ? rest : [first, ...rest].filter(Boolean);

  return (
    <>
      <Title />
      <Description />
      {imports ? (
        <>
          <Heading>Import</Heading>
          <Source code={imports} dark language="tsx" />
          {imports.includes('\n') ? (
            <Markdown>
              {`The second form loads this component alone. Use it where the bundler does not remove unused exports, which is how Metro bundles by default; the [performance guide](${PERFORMANCE_GUIDE}) has the measurements.`}
            </Markdown>
          ) : null}
        </>
      ) : null}
      {usage ? (
        <>
          <Heading>Usage</Heading>
          <Description of={usage.moduleExport} />
          <Canvas
            of={usage.moduleExport}
            source={source ? {code: source, language: 'tsx'} : undefined}
            sourceState="shown"
          />
        </>
      ) : null}
      {examples.length > 0 ? (
        <>
          <Heading>Examples</Heading>
          {examples.map((story) => (
            <Fragment key={story.id}>
              <Subheading>{story.name}</Subheading>
              <Description of={story.moduleExport} />
              <Canvas of={story.moduleExport} />
            </Fragment>
          ))}
        </>
      ) : null}
      {typeof accessibility === 'string' ? (
        <>
          <Heading>Accessibility</Heading>
          <Markdown>{accessibility}</Markdown>
        </>
      ) : null}
      {component && first ? (
        <>
          <Heading>Props</Heading>
          <Description of={first.moduleExport} />
          <Canvas of={first.moduleExport} />
          <Controls of={first.moduleExport} />
        </>
      ) : null}
    </>
  );
}
