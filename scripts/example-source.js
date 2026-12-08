/**
 * Usage examples
 *
 * Every public component has a `<Name>.example.tsx` beside it: a small screen
 * that the type checker, the linter and Jest treat as real code, that the
 * `Usage` story renders, and whose source the component page prints.
 *
 * In this repository an example imports the component from its file. An
 * application imports it from the package, so the printed source replaces
 * those imports with one import from `cpk-ui`.
 */

const fs = require('fs');
const path = require('path');
const ts = require('typescript');

const PACKAGE = 'cpk-ui';
const PRINT_WIDTH = 80;

function listExampleFiles(directory) {
  return fs
    .readdirSync(directory, {withFileTypes: true})
    .flatMap((entry) => {
      const entryPath = path.join(directory, entry.name);

      if (entry.isDirectory()) return listExampleFiles(entryPath);

      return /\.example\.tsx$/.test(entry.name) ? [entryPath] : [];
    })
    .sort();
}

function packageImport(names) {
  const values = names.filter((name) => !name.isType).map((name) => name.name);
  const types = names.filter((name) => name.isType).map((name) => name.name);

  values.sort();
  types.sort();

  const keyword = values.length === 0 ? 'import type' : 'import';
  const specifiers =
    values.length === 0
      ? types
      : [...values, ...types.map((name) => `type ${name}`)];
  const oneLine = `${keyword} {${specifiers.join(', ')}} from '${PACKAGE}';`;

  return oneLine.length <= PRINT_WIDTH
    ? oneLine
    : `${keyword} {\n${specifiers.map((name) => `  ${name},`).join('\n')}\n} from '${PACKAGE}';`;
}

/**
 * @param {string} source The example file as it is in this repository.
 * @param {string} fileName Named in the errors.
 * @returns {{code: string, names: string[]}} The source an application would
 * write, and the names it imports from the package.
 */
function asConsumerSource(source, fileName) {
  const file = ts.createSourceFile(
    fileName,
    source,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );
  const local = file.statements.filter(
    (statement) =>
      ts.isImportDeclaration(statement) &&
      ts.isStringLiteral(statement.moduleSpecifier) &&
      statement.moduleSpecifier.text.startsWith('.'),
  );

  if (local.length === 0) {
    throw new Error(`${fileName} imports nothing from this package`);
  }

  const names = [];

  for (const declaration of local) {
    const clause = declaration.importClause;
    const bindings = clause && clause.namedBindings;

    if (!bindings || !ts.isNamedImports(bindings) || clause.name) {
      throw new Error(
        `${fileName}: import the public names by name, as an application does (${declaration.getText()})`,
      );
    }

    for (const element of bindings.elements) {
      if (element.propertyName) {
        throw new Error(
          `${fileName}: do not rename ${element.propertyName.text} on import`,
        );
      }

      names.push({
        name: element.name.text,
        isType: clause.isTypeOnly || element.isTypeOnly,
      });
    }
  }

  let code = '';
  let position = 0;

  local.forEach((declaration, index) => {
    code += source.slice(position, declaration.getStart());
    if (index === 0) code += packageImport(names);
    position = declaration.getEnd();
  });
  code += source.slice(position);

  return {
    // A removed import leaves its blank line behind.
    code: code.replace(/\n{3,}/g, '\n\n'),
    names: names.map((name) => name.name),
  };
}

/**
 * @param {string} root The repository root.
 * @returns {Record<string, string>} The printed source of every example, by
 * its path from the root.
 */
function exampleSources(root) {
  return Object.fromEntries(
    listExampleFiles(path.join(root, 'src', 'components')).map((file) => {
      const relative = path.relative(root, file).split(path.sep).join('/');

      return [
        relative,
        asConsumerSource(fs.readFileSync(file, 'utf8'), relative).code,
      ];
    }),
  );
}

module.exports = {asConsumerSource, exampleSources, listExampleFiles};
