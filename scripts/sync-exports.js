#!/usr/bin/env node

/**
 * Subpath Exports
 *
 * Gives every public component its own entry in lib/package.json, so an app
 * can write `import {Button} from 'cpk-ui/Button'` and bundle that component
 * alone instead of the whole library.
 *
 * Usage: node scripts/sync-exports.js          rewrites lib/package.json
 *        node scripts/sync-exports.js --check  fails when it is out of date
 */

const fs = require('fs');
const path = require('path');
const ts = require('typescript');

const root = path.resolve(__dirname, '..');
const indexPath = path.join(root, 'src', 'index.tsx');
const manifestPath = path.join(root, 'lib', 'package.json');

/** `{'./Button': {types, default}}` for each component src/index.tsx exports. */
function componentExports() {
  const sourceFile = ts.createSourceFile(
    indexPath,
    fs.readFileSync(indexPath, 'utf8'),
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );

  return Object.fromEntries(
    sourceFile.statements
      .filter(ts.isExportDeclaration)
      .map((statement) => statement.moduleSpecifier)
      .filter((specifier) => specifier && ts.isStringLiteral(specifier))
      .map((specifier) => specifier.text)
      .filter((modulePath) => modulePath.startsWith('./components/'))
      .sort((a, b) => path.basename(a).localeCompare(path.basename(b)))
      .map((modulePath) => [
        `./${path.basename(modulePath)}`,
        {types: `${modulePath}.d.ts`, default: `${modulePath}.js`},
      ]),
  );
}

/** The manifest's exports with the component entries replaced by `components`. */
function withComponents(exportsMap, components) {
  const isComponent = (target) =>
    typeof target === 'object' &&
    typeof target.default === 'string' &&
    target.default.startsWith('./components/') &&
    !target.default.includes('*');
  const entries = Object.entries(exportsMap).filter(
    ([, target]) => !isComponent(target),
  );
  // After the root and package.json, before the folders and the patterns.
  const at = entries.findIndex(([key]) => key === './package.json') + 1;

  return Object.fromEntries([
    ...entries.slice(0, at),
    ...Object.entries(components),
    ...entries.slice(at),
  ]);
}

function main() {
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const expected = withComponents(manifest.exports, componentExports());

  if (JSON.stringify(expected) === JSON.stringify(manifest.exports)) {
    console.log(
      `Subpath exports: ${Object.keys(componentExports()).length} components`,
    );

    return;
  }

  if (process.argv.includes('--check')) {
    console.error(
      'lib/package.json exports do not match the components in src/index.tsx.\nRun `node scripts/sync-exports.js` and commit the result.',
    );
    process.exit(1);
  }

  manifest.exports = expected;
  fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
  console.log(
    `Wrote ${Object.keys(componentExports()).length} component exports to lib/package.json`,
  );
}

main();
