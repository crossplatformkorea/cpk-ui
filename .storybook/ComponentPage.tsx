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
import * as library from '../src';
import {pageLink} from '../src/docs/onSite';

type Field = {
  name: string;
  type: string;
  optional: boolean;
  description: string;
};

type PageTypes = {
  props: Record<string, Field[]>;
  styleParts: Record<string, Field[]>;
  types: Record<string, Field[]>;
};

/** The printed source of every `*.example.tsx`; see scripts/example-source.js. */
declare const __CPK_EXAMPLE_SOURCES__: Record<string, string>;
/** By component directory; see scripts/type-reference.js. */
declare const __CPK_TYPE_REFERENCE__: Record<string, PageTypes>;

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

function pageTypes(storyFile: unknown): PageTypes | undefined {
  if (typeof storyFile !== 'string') return undefined;

  return __CPK_TYPE_REFERENCE__[
    storyFile.replace(/^\.\//, '').replace(/\/[^/]+$/, '')
  ];
}

/** Whether a story file documents a component of the package itself. */
function isPublicComponent(component: unknown): boolean {
  return Object.values(library).some(
    (exported) =>
      exported === component ||
      // A namespace of components, such as Typography.Body1.
      (typeof exported === 'object' &&
        exported !== null &&
        Object.values(exported).includes(component)),
  );
}

/** A comment as the table prints it: `code` between backticks. */
function Comment({children}: {children: string}): ReactElement {
  return (
    <>
      {children
        .split('`')
        .map((part, index) =>
          index % 2 === 1 ? <code key={index}>{part}</code> : part,
        )}
    </>
  );
}

function FieldTable({fields}: {fields: Field[]}): ReactElement {
  return (
    <table className="cpk-fields sb-unstyled">
      <thead>
        <tr>
          <th>Name</th>
          <th>Type</th>
          <th>Description</th>
        </tr>
      </thead>
      <tbody>
        {fields.map((field) => (
          <tr key={field.name}>
            <td>
              <code>{field.name}</code>
              {field.optional ? null : <span title="Required">*</span>}
            </td>
            <td>
              <code>{field.type}</code>
            </td>
            <td>
              <Comment>{field.description}</Comment>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/**
 * The page of one component, in the order a reader needs it: what it is, how
 * to import it, a complete example to copy, its variants, what it does for
 * assistive technology, then every prop.
 *
 * The parts come from the story file: `parameters.docs.description.component`,
 * the `Usage` story with the `*.example.tsx` beside it, the comment above each
 * story, and `parameters.docs.accessibility`. The tables come from the
 * comments in the component's source.
 */
export function ComponentPage(): ReactElement {
  const stories = useContext(DocsContext)
    .componentStories()
    .filter((story) => story.tags.includes('autodocs'));
  const usage = stories.find((story) => story.name === USAGE);
  const [first, ...rest] = stories.filter((story) => story !== usage);
  const {component, parameters, title} = first ?? usage ?? {};
  const name = title?.split('/').pop() ?? '';
  const imports = importSource(name);
  const source = exampleSource(parameters?.fileName);
  const {props, styleParts, types} = pageTypes(parameters?.fileName) ?? {};
  const parts = styleParts?.[name];
  const isPublic = isPublicComponent(component);
  const typeNames = Object.keys(types ?? {});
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
          {/* A story file may render a demo of its own, as the one for the
              alert dialog does. Its controls are then the demo's, and the
              props of the component are printed from the source. */}
          <Heading>{isPublic ? 'Props' : 'Playground'}</Heading>
          <Description of={first.moduleExport} />
          <Canvas of={first.moduleExport} />
          <Controls of={first.moduleExport} />
          {!isPublic && props?.[name] ? (
            <>
              <Heading>Props</Heading>
              <FieldTable fields={props[name]} />
            </>
          ) : null}
          {parts ? (
            <>
              <Subheading>Parts of styles</Subheading>
              <FieldTable fields={parts} />
            </>
          ) : null}
        </>
      ) : null}
      {types && typeNames.length > 0 ? (
        <>
          <Heading>Types</Heading>
          <Markdown>
            {`Exported with the component: \`import type {${typeNames[0]}} from 'cpk-ui'\`. A required field is marked \`*\`.`}
          </Markdown>
          {typeNames.map((typeName) => (
            <Fragment key={typeName}>
              <Subheading>{typeName}</Subheading>
              <FieldTable fields={types[typeName]} />
            </Fragment>
          ))}
        </>
      ) : null}
    </>
  );
}
