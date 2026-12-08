#!/usr/bin/env node

/**
 * Prop Documentation Checker
 *
 * The props table of every component page is generated from the JSDoc
 * comment on each prop. This script lists the props a public component
 * declares in this repository and fails when one of them has no comment, so
 * a table never shows an empty description.
 *
 * Props inherited from React Native (for example every `TextInput` prop of
 * EditText) are documented by React Native and are not checked.
 *
 * The table shows the type of `styles` by its name only, so the comment on
 * `styles` has to name every part it styles, and each part has a comment of
 * its own for the editor.
 *
 * Usage: node scripts/check-prop-docs.js [--list]
 *   --list  Print every undocumented prop instead of a count per component.
 */

const path = require('path');
const ts = require('typescript');

const root = path.resolve(__dirname, '..');
const sourceRoot = path.join(root, 'src');
const indexPath = path.join(sourceRoot, 'index.tsx');
const LIST = process.argv.includes('--list');

const configPath = path.join(root, 'tsconfig.json');
const config = ts.parseJsonConfigFileContent(
  ts.readConfigFile(configPath, ts.sys.readFile).config,
  ts.sys,
  root,
);
const program = ts.createProgram({
  rootNames: [indexPath],
  options: {...config.options, noEmit: true},
});
const checker = program.getTypeChecker();
const indexFile = program.getSourceFile(indexPath);

const componentModules = indexFile.statements
  .filter(ts.isExportDeclaration)
  .map((statement) => statement.moduleSpecifier)
  .filter((specifier) => specifier && ts.isStringLiteral(specifier))
  .map((specifier) => specifier.text)
  .filter((modulePath) => modulePath.startsWith('./components/'));

function isDeclaredHere(symbol) {
  return (symbol.declarations || []).some((declaration) => {
    const file = declaration.getSourceFile().fileName;

    return file.startsWith(sourceRoot) && !file.includes('node_modules');
  });
}

function propsOf(type) {
  const [signature] = type.getCallSignatures();
  const [parameter] = signature ? signature.getParameters() : [];

  if (!parameter) return undefined;

  const propsType = checker.getTypeOfSymbol(parameter);

  // A union of prop shapes (for example a controlled and an uncontrolled
  // form) documents each member.
  const members = propsType.isUnion() ? propsType.types : [propsType];
  const props = new Map();

  for (const member of members) {
    for (const prop of checker.getPropertiesOfType(member)) {
      if (!props.has(prop.name)) props.set(prop.name, prop);
    }
  }

  return [...props.values()];
}

function checkFields(typeName, type) {
  const members = type.isUnion() ? type.types : [type];

  if (!members.every((member) => member.flags & ts.TypeFlags.Object)) return;

  const seen = new Set();

  for (const member of members) {
    for (const field of checker.getPropertiesOfType(member)) {
      if (seen.has(field.name) || !isDeclaredHere(field)) continue;
      seen.add(field.name);

      if (isNew(field) && text(field) === '') {
        undocumented.push({component: typeName, prop: field.name});
      }
    }
  }
}

function isComponentName(name) {
  return /^[A-Z]/.test(name) && !/^[A-Z0-9_]+$/.test(name);
}

const undocumented = [];
const unnamedParts = [];
const counted = new Set();
let checked = 0;

/**
 * False for a prop that was already checked: a component and its exported
 * props type declare the same props.
 */
function isNew(symbol) {
  const [declaration] = symbol.declarations || [];

  if (!declaration || counted.has(declaration)) return false;
  counted.add(declaration);
  checked += 1;

  return true;
}

function text(symbol) {
  return ts.displayPartsToString(symbol.getDocumentationComment(checker));
}

/** The parts a `styles` prop accepts, when its type is declared here. */
function styleParts(prop) {
  const type = checker.getNonNullableType(checker.getTypeOfSymbol(prop));

  return type.isUnion()
    ? []
    : checker.getPropertiesOfType(type).filter(isDeclaredHere);
}

function check(componentName, type) {
  const props = propsOf(type);

  if (!props) return false;

  for (const prop of props) {
    if (!isDeclaredHere(prop) || !isNew(prop)) continue;

    if (text(prop) === '') {
      undocumented.push({component: componentName, prop: prop.name});
      continue;
    }

    if (prop.name !== 'styles') continue;

    for (const part of styleParts(prop)) {
      if (isNew(part) && text(part) === '') {
        undocumented.push({
          component: componentName,
          prop: `styles.${part.name}`,
        });
      }
      if (!text(prop).includes(`\`${part.name}\``)) {
        unnamedParts.push({component: componentName, part: part.name});
      }
    }
  }

  return true;
}

for (const modulePath of componentModules) {
  const file = program.getSourceFile(
    path.resolve(sourceRoot, `${modulePath}.tsx`),
  );
  const moduleSymbol = file && checker.getSymbolAtLocation(file);

  if (!moduleSymbol) {
    throw new Error(`Cannot read ${modulePath}`);
  }

  for (const exported of checker.getExportsOfModule(moduleSymbol)) {
    if (!isComponentName(exported.name)) continue;

    const symbol =
      exported.flags & ts.SymbolFlags.Alias
        ? checker.getAliasedSymbol(exported)
        : exported;

    if (!(symbol.flags & ts.SymbolFlags.Value) || !symbol.valueDeclaration) {
      // An exported object type, such as the options of `snackbar.open()` or
      // one item of a list: an application fills in its fields too.
      checkFields(exported.name, checker.getDeclaredTypeOfSymbol(symbol));
      continue;
    }

    const type = checker.getTypeOfSymbolAtLocation(
      symbol,
      symbol.valueDeclaration,
    );

    if (check(exported.name, type)) continue;

    // A namespace of components, such as Typography.Body1.
    for (const member of checker.getPropertiesOfType(type)) {
      if (!isComponentName(member.name) || !member.valueDeclaration) continue;

      check(
        `${exported.name}.${member.name}`,
        checker.getTypeOfSymbolAtLocation(member, member.valueDeclaration),
      );
    }
  }
}

if (undocumented.length > 0) {
  const byComponent = new Map();

  for (const {component, prop} of undocumented) {
    if (!byComponent.has(component)) byComponent.set(component, []);
    byComponent.get(component).push(prop);
  }

  console.error(
    `${undocumented.length} of ${checked} props and fields have no JSDoc comment, so the props table and the editor show nothing for them:`,
  );
  for (const [component, props] of byComponent) {
    console.error(
      LIST
        ? `- ${component}: ${props.join(', ')}`
        : `- ${component}: ${props.length}`,
    );
  }
}

if (unnamedParts.length > 0) {
  console.error(
    'The comment on `styles` does not name these parts (write each in backticks):',
  );
  for (const {component, part} of unnamedParts) {
    console.error(`- ${component}: ${part}`);
  }
}

if (undocumented.length + unnamedParts.length > 0) {
  process.exit(1);
}

console.log(
  `Prop documentation: ${checked}/${checked} props and fields described`,
);
