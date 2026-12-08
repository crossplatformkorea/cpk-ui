import React, {type ReactElement} from 'react';

export type Field = {
  name: string;
  type: string;
  optional: boolean;
  description: string;
};

export type PageTypes = {
  props: Record<string, Field[]>;
  styleParts: Record<string, Field[]>;
  types: Record<string, Field[]>;
};

/** By component directory; see scripts/type-reference.js. */
declare const __CPK_TYPE_REFERENCE__: Record<string, PageTypes>;

/** What the source declares in one directory, such as `src/providers`. */
export function typesIn(directory: string): PageTypes | undefined {
  return __CPK_TYPE_REFERENCE__[directory];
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

export function FieldTable({fields}: {fields: Field[]}): ReactElement {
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
 * The props of a component that has no page of its own, read from its
 * source: `<PropsOf component="CpkProvider" directory="src/providers" />`.
 */
export function PropsOf({
  component,
  directory,
}: {
  component: string;
  directory: string;
}): ReactElement | null {
  const fields = typesIn(directory)?.props[component];

  return fields ? <FieldTable fields={fields} /> : null;
}
