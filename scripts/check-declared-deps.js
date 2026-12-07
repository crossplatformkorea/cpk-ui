#!/usr/bin/env node

/**
 * Declared Dependency Checker
 *
 * Compares the packages the published source imports with the dependencies
 * and peer dependencies in lib/package.json. Fails when the source imports a
 * package the manifest does not declare, or the manifest declares a package
 * the source never imports.
 *
 * Usage: node scripts/check-declared-deps.js
 */

const fs = require('fs');
const path = require('path');
const ts = require('typescript');

const root = path.resolve(__dirname, '..');
const sourceRoot = path.join(root, 'src');
const manifest = JSON.parse(
  fs.readFileSync(path.join(root, 'lib', 'package.json'), 'utf8'),
);

// Declared packages the source does not import itself, with the reason each
// one still has to be installed by the consumer.
const REQUIRED_WITHOUT_IMPORT = {
  'babel-plugin-kstyled': 'compiles the kstyled templates at build time',
  'expo-screen-orientation': 'peer dependency of @expo/match-media',
  'react-native-worklets': 'peer dependency of react-native-reanimated',
};

const UNPUBLISHED_FILE = /\.(test|spec|stories|example)\.[jt]sx?$/;
const UNPUBLISHED_DIRECTORIES = new Set(['test', '__tests__', '__mocks__']);

function listSourceFiles(directory) {
  return fs.readdirSync(directory, {withFileTypes: true}).flatMap((entry) => {
    const entryPath = path.join(directory, entry.name);

    if (entry.isDirectory()) {
      return UNPUBLISHED_DIRECTORIES.has(entry.name)
        ? []
        : listSourceFiles(entryPath);
    }

    return /\.tsx?$/.test(entry.name) && !UNPUBLISHED_FILE.test(entry.name)
      ? [entryPath]
      : [];
  });
}

function packageName(specifier) {
  if (specifier.startsWith('.') || path.isAbsolute(specifier)) {
    return null;
  }

  const segments = specifier.split('/');

  return specifier.startsWith('@')
    ? segments.slice(0, 2).join('/')
    : segments[0];
}

function listImportedSpecifiers(filePath) {
  const sourceFile = ts.createSourceFile(
    filePath,
    fs.readFileSync(filePath, 'utf8'),
    ts.ScriptTarget.Latest,
    true,
    filePath.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );
  const specifiers = [];

  const visit = (node) => {
    if (
      (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) &&
      node.moduleSpecifier &&
      ts.isStringLiteral(node.moduleSpecifier)
    ) {
      specifiers.push(node.moduleSpecifier.text);
    } else if (
      ts.isCallExpression(node) &&
      node.arguments.length === 1 &&
      ts.isStringLiteral(node.arguments[0]) &&
      (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
        (ts.isIdentifier(node.expression) &&
          node.expression.text === 'require'))
    ) {
      specifiers.push(node.arguments[0].text);
    } else if (
      ts.isImportTypeNode(node) &&
      ts.isLiteralTypeNode(node.argument) &&
      ts.isStringLiteral(node.argument.literal)
    ) {
      // `typeof import('pkg')` survives into the published declarations.
      specifiers.push(node.argument.literal.text);
    }

    ts.forEachChild(node, visit);
  };

  visit(sourceFile);

  return specifiers;
}

const importedBy = new Map();

for (const filePath of listSourceFiles(sourceRoot)) {
  for (const specifier of listImportedSpecifiers(filePath)) {
    const name = packageName(specifier);

    if (!name) continue;
    if (!importedBy.has(name)) importedBy.set(name, []);
    importedBy.get(name).push(path.relative(root, filePath));
  }
}

const declared = new Set([
  ...Object.keys(manifest.dependencies || {}),
  ...Object.keys(manifest.peerDependencies || {}),
]);

const undeclared = [...importedBy.keys()]
  .filter((name) => !declared.has(name))
  .sort();
const unused = [...declared]
  .filter((name) => !importedBy.has(name) && !REQUIRED_WITHOUT_IMPORT[name])
  .sort();
const staleExceptions = Object.keys(REQUIRED_WITHOUT_IMPORT)
  .filter((name) => !declared.has(name) || importedBy.has(name))
  .sort();

if (undeclared.length > 0) {
  console.error('Imported by src but not declared in lib/package.json:');
  for (const name of undeclared) {
    console.error(`- ${name} (${importedBy.get(name)[0]})`);
  }
}

if (unused.length > 0) {
  console.error('Declared in lib/package.json but never imported by src:');
  for (const name of unused) {
    console.error(`- ${name}`);
  }
}

if (staleExceptions.length > 0) {
  console.error('Exceptions in this script that no longer apply:');
  for (const name of staleExceptions) {
    console.error(`- ${name}`);
  }
}

if (undeclared.length + unused.length + staleExceptions.length > 0) {
  process.exit(1);
}

console.log(
  `Declared dependencies: ${importedBy.size}/${importedBy.size} imported packages declared`,
);
