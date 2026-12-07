#!/usr/bin/env node

/**
 * Public API Check
 *
 * Lists everything src/index.tsx exports, values and types, and compares it
 * with scripts/public-api.json. Adding, removing or renaming a public export
 * is then a visible line in a diff instead of a side effect of `export *`.
 *
 * Usage: node scripts/check-public-api.js          fails when they differ
 *        node scripts/check-public-api.js --write  records the current API
 */

const fs = require('fs');
const path = require('path');
const ts = require('typescript');

const root = path.resolve(__dirname, '..');
const indexPath = path.join(root, 'src', 'index.tsx');
const recordPath = path.join(__dirname, 'public-api.json');

function publicApi() {
  const program = ts.createProgram([indexPath], {
    allowSyntheticDefaultImports: true,
    esModuleInterop: true,
    jsx: ts.JsxEmit.ReactJSX,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    noEmit: true,
    skipLibCheck: true,
    target: ts.ScriptTarget.ESNext,
  });
  const checker = program.getTypeChecker();
  const moduleSymbol = checker.getSymbolAtLocation(
    program.getSourceFile(indexPath),
  );
  const api = {values: [], types: []};

  for (const symbol of checker.getExportsOfModule(moduleSymbol)) {
    const target =
      symbol.flags & ts.SymbolFlags.Alias
        ? checker.getAliasedSymbol(symbol)
        : symbol;

    (target.flags & ts.SymbolFlags.Value ? api.values : api.types).push(
      symbol.name,
    );
  }

  api.values.sort();
  api.types.sort();

  return api;
}

function main() {
  const current = publicApi();

  if (process.argv.includes('--write')) {
    fs.writeFileSync(recordPath, `${JSON.stringify(current, null, 2)}\n`);
    console.log(
      `Recorded ${current.values.length} values and ${current.types.length} types in scripts/public-api.json`,
    );

    return;
  }

  const recorded = JSON.parse(fs.readFileSync(recordPath, 'utf8'));
  const changes = [];

  for (const kind of ['values', 'types']) {
    for (const name of current[kind]) {
      if (!recorded[kind].includes(name)) changes.push(`+ ${name} (${kind})`);
    }
    for (const name of recorded[kind]) {
      if (!current[kind].includes(name)) changes.push(`- ${name} (${kind})`);
    }
  }

  if (changes.length > 0) {
    console.error(
      `The public API differs from scripts/public-api.json:\n${changes.join('\n')}\nIf the change is intended, run \`node scripts/check-public-api.js --write\`, commit the result and note it in the changelog. Removing or renaming an export is a breaking change.`,
    );
    process.exit(1);
  }

  console.log(
    `Public API: ${current.values.length} values, ${current.types.length} types`,
  );
}

main();
