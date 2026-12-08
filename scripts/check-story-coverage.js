#!/usr/bin/env node

/**
 * Story Coverage
 *
 * Every public component has a story file, and every story file has what its
 * documentation page is built from: a description of the component, a `Usage`
 * story that renders the `<Name>.example.tsx` beside it, a comment above each
 * story, and the accessibility notes.
 *
 * Usage: node scripts/check-story-coverage.js
 */

const fs = require('fs');
const path = require('path');
const ts = require('typescript');

const {asConsumerSource} = require('./example-source');
const publicApi = require('./public-api.json');

const root = path.resolve(__dirname, '..');
const publicNames = new Set([...publicApi.values, ...publicApi.types]);
const indexPath = path.join(root, 'src', 'index.tsx');
const sourceText = fs.readFileSync(indexPath, 'utf8');
const sourceFile = ts.createSourceFile(
  indexPath,
  sourceText,
  ts.ScriptTarget.Latest,
  true,
  ts.ScriptKind.TSX,
);

const componentExports = sourceFile.statements
  .filter(ts.isExportDeclaration)
  .map((statement) => statement.moduleSpecifier)
  .filter((specifier) => specifier && ts.isStringLiteral(specifier))
  .map((specifier) => specifier.text)
  .filter((modulePath) => modulePath.startsWith('./components/'));

function unwrapExpression(expression) {
  let current = expression;

  while (
    ts.isAsExpression(current) ||
    ts.isParenthesizedExpression(current) ||
    ts.isSatisfiesExpression(current)
  ) {
    current = current.expression;
  }

  return current;
}

function getProperty(object, name) {
  return object.properties.find(
    (property) =>
      ts.isPropertyAssignment(property) &&
      ((ts.isIdentifier(property.name) && property.name.text === name) ||
        (ts.isStringLiteral(property.name) && property.name.text === name)),
  );
}

function getNestedProperty(object, pathSegments) {
  let current = object;

  for (const segment of pathSegments) {
    const property = getProperty(current, segment);
    if (!property) return undefined;

    const value = unwrapExpression(property.initializer);
    if (segment === pathSegments.at(-1)) return value;
    if (!ts.isObjectLiteralExpression(value)) return undefined;
    current = value;
  }

  return undefined;
}

const qualityFailures = [];
let storyCount = 0;

function hasDescription(statement, declaration) {
  if (ts.getJSDocCommentsAndTags(statement).length > 0) return true;

  const story = declaration.initializer
    ? unwrapExpression(declaration.initializer)
    : undefined;

  return Boolean(
    story &&
    ts.isObjectLiteralExpression(story) &&
    getNestedProperty(story, ['parameters', 'docs', 'description', 'story']),
  );
}

function checkExample(storyPath, relativePath) {
  const examplePath = storyPath.replace(/\.stories\.tsx$/, '.example.tsx');
  const exampleName = path.basename(examplePath);

  if (!fs.existsSync(examplePath)) {
    qualityFailures.push(`${relativePath}: add ${exampleName} beside it`);

    return;
  }

  const source = fs.readFileSync(examplePath, 'utf8');

  if (!/^export default function [A-Z]\w*\(/m.test(source)) {
    qualityFailures.push(
      `${exampleName}: export the example as a named default function`,
    );
  }

  try {
    const privateNames = asConsumerSource(source, exampleName).names.filter(
      (name) => !publicNames.has(name),
    );

    if (privateNames.length > 0) {
      qualityFailures.push(
        `${exampleName}: ${privateNames.join(', ')} cannot be imported from the package`,
      );
    }
  } catch (error) {
    qualityFailures.push(error.message);
  }
}

const missingStories = componentExports.filter((modulePath) => {
  const componentDirectory = path.dirname(
    path.resolve(path.dirname(indexPath), modulePath),
  );
  const storyFiles = fs
    .readdirSync(componentDirectory)
    .filter((file) => /\.stories\.(js|jsx|ts|tsx)$/.test(file));

  for (const storyFile of storyFiles) {
    checkStoryFile(path.join(componentDirectory, storyFile));
  }

  return storyFiles.length === 0;
});

function checkStoryFile(storyPath) {
  const storySource = fs.readFileSync(storyPath, 'utf8');
  const storyAst = ts.createSourceFile(
    storyPath,
    storySource,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );
  const metaDeclaration = storyAst.statements
    .filter(ts.isVariableStatement)
    .flatMap((statement) => [...statement.declarationList.declarations])
    .find(
      (declaration) =>
        ts.isIdentifier(declaration.name) && declaration.name.text === 'meta',
    );
  const metaValue = metaDeclaration?.initializer
    ? unwrapExpression(metaDeclaration.initializer)
    : undefined;
  const relativePath = path.relative(root, storyPath);

  if (!metaValue || !ts.isObjectLiteralExpression(metaValue)) {
    qualityFailures.push(`${relativePath}: missing structured meta object`);
    return;
  }

  const titleValue = getNestedProperty(metaValue, ['title']);
  const allowedCategories = [
    'Actions',
    'Charts',
    'Display',
    'Feedback',
    'Foundations',
    'Inputs',
    'Media',
    'System',
  ];
  const title = ts.isStringLiteral(titleValue) ? titleValue.text : undefined;
  if (
    !title ||
    !allowedCategories.some((category) => title.startsWith(`${category}/`))
  ) {
    qualityFailures.push(
      `${relativePath}: invalid or missing navigation title`,
    );
  }

  if (!getNestedProperty(metaValue, ['component'])) {
    qualityFailures.push(`${relativePath}: missing component metadata`);
  }
  if (!getNestedProperty(metaValue, ['decorators'])) {
    qualityFailures.push(`${relativePath}: missing theme decorator`);
  }
  if (
    !getNestedProperty(metaValue, [
      'parameters',
      'docs',
      'description',
      'component',
    ])
  ) {
    qualityFailures.push(`${relativePath}: missing component documentation`);
  }
  if (getNestedProperty(metaValue, ['parameters', 'notes'])) {
    qualityFailures.push(
      `${relativePath}: legacy notes duplicate the docs page`,
    );
  }

  if (!getNestedProperty(metaValue, ['parameters', 'docs', 'accessibility'])) {
    qualityFailures.push(
      `${relativePath}: missing parameters.docs.accessibility`,
    );
  }

  const exportedStories = storyAst.statements
    .filter(ts.isVariableStatement)
    .filter((statement) =>
      statement.modifiers?.some(
        (modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword,
      ),
    )
    .flatMap((statement) =>
      statement.declarationList.declarations
        .filter((declaration) => ts.isIdentifier(declaration.name))
        .map((declaration) => ({
          name: declaration.name.text,
          described: hasDescription(statement, declaration),
        })),
    );
  storyCount += exportedStories.length;

  // The Usage story and one more: a component with a single state still has
  // something to compare it with.
  if (exportedStories.length < 3) {
    qualityFailures.push(
      `${relativePath}: add the Usage story and at least two visual states`,
    );
  }
  if (exportedStories[0]?.name !== 'Usage') {
    qualityFailures.push(`${relativePath}: the first story must be Usage`);
  }

  const undescribed = exportedStories
    .filter((story) => !story.described)
    .map((story) => story.name);

  if (undescribed.length > 0) {
    qualityFailures.push(
      `${relativePath}: no comment above ${undescribed.join(', ')}`,
    );
  }

  checkExample(storyPath, relativePath);

  const genericCopy = /## Features|\bA (?:flexible|versatile|powerful)\b/i;
  if (genericCopy.test(storySource)) {
    qualityFailures.push(`${relativePath}: replace generic feature-list copy`);
  }
}

if (missingStories.length > 0) {
  console.error('Public components without a colocated Storybook story:');
  for (const modulePath of missingStories) {
    console.error(`- ${modulePath}`);
  }
  process.exit(1);
}

if (qualityFailures.length > 0) {
  console.error('Storybook quality checks failed:');
  for (const failure of qualityFailures) {
    console.error(`- ${failure}`);
  }
  process.exit(1);
}

console.log(
  `Storybook quality: ${componentExports.length}/${componentExports.length} public components, ${storyCount} stories`,
);
