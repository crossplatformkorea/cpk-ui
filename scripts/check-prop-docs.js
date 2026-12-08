#!/usr/bin/env node

/**
 * Prop Documentation Checker
 *
 * The props table of every component page is generated from the JSDoc
 * comment on each prop, and an editor shows the same comment on hover. This
 * script fails when a prop of a public component, or a field of an object
 * type exported beside it, has no comment.
 *
 * The table shows the type of `styles` by its name only, so the comment on
 * `styles` has to name every part it styles.
 *
 * An application that wraps a component needs the type of its props, so
 * every component also exports `<Name>Props`.
 *
 * Usage: node scripts/check-prop-docs.js [--list]
 *   --list  Print every undocumented prop instead of a count per component.
 */

const path = require('path');

const publicApi = require('./public-api.json');
const {typeReference} = require('./type-reference');

const LIST = process.argv.includes('--list');
const reference = typeReference(path.resolve(__dirname, '..'));

const undocumented = [];
const unnamedParts = [];
const withoutPropsType = new Set();
const counted = new Set();

/** Reports a field with no comment, once however many types declare it. */
function check(owner, field, prefix = '') {
  if (counted.has(field.id)) return;
  counted.add(field.id);

  if (field.description === '') {
    undocumented.push({owner, name: `${prefix}${field.name}`});
  }
}

for (const {components, types} of Object.values(reference)) {
  for (const [name, {props, styleParts}] of Object.entries(components)) {
    // `Typography.Body1` and `TypographyInverted.Body1` share `TypographyProps`.
    const component = name.split('.')[0].replace(/Inverted$/, '');

    if (!publicApi.types.includes(`${component}Props`)) {
      withoutPropsType.add(component);
    }

    for (const prop of props) check(name, prop);
    for (const part of styleParts) check(name, part, 'styles.');

    const styles = props.find((prop) => prop.name === 'styles');

    for (const part of styleParts) {
      if (
        styles.description &&
        !styles.description.includes(`\`${part.name}\``)
      ) {
        unnamedParts.push({owner: name, name: part.name});
      }
    }
  }

  for (const [name, fields] of Object.entries(types)) {
    for (const field of fields) check(name, field);
  }
}

function print(title, entries) {
  if (entries.length === 0) return;

  const byOwner = new Map();

  for (const {owner, name} of entries) {
    if (!byOwner.has(owner)) byOwner.set(owner, []);
    byOwner.get(owner).push(name);
  }

  console.error(title);
  for (const [owner, names] of byOwner) {
    console.error(
      LIST ? `- ${owner}: ${names.join(', ')}` : `- ${owner}: ${names.length}`,
    );
  }
}

print(
  `${undocumented.length} of ${counted.size} props and fields have no JSDoc comment, so the props table and the editor show nothing for them:`,
  undocumented,
);
print(
  'The comment on `styles` does not name these parts (write each in backticks):',
  unnamedParts,
);

if (withoutPropsType.size > 0) {
  console.error(
    `These components export no props type: ${[...withoutPropsType].map((name) => `${name}Props`).join(', ')}`,
  );
}

if (undocumented.length + unnamedParts.length + withoutPropsType.size > 0) {
  process.exit(1);
}

console.log(
  `Prop documentation: ${counted.size}/${counted.size} props and fields described`,
);
