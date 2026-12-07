#!/usr/bin/env node

/**
 * Consumer Smoke Test
 *
 * Installs the packed npm tarball into a copy of examples/consumer, outside
 * this repository, then typechecks that app, exports its web bundle with and
 * without the kstyled Babel plugin, and drives both bundles in a headless
 * browser. This is the only check that resolves cpk-ui the way an application
 * does: through the published manifest, with none of this repository's
 * node_modules.
 *
 * It also measures what cpk-ui adds to the app's web bundle, against the same
 * app without it: one screen (a provider, a heading and a button), exported
 * once with subpath imports and once with the same names imported from the
 * package root. Either number over scripts/bundle-budget.json fails the run.
 *
 * Usage: node scripts/consumer-smoke.js [--expo <sdk>] [--keep]
 *   --expo <sdk>  Move the app to that Expo SDK (for example 58) before the
 *                 checks. Without it the app stays on the SDK in its manifest.
 *   --keep        Keep the temporary app folder.
 * Requires: bun run build, and `bunx playwright install chromium` once.
 */

const {execFileSync} = require('child_process');
const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const LIB = path.join(ROOT, 'lib');
const FIXTURE = path.join(ROOT, 'examples', 'consumer');
const BUDGET = JSON.parse(
  fs.readFileSync(path.join(__dirname, 'bundle-budget.json'), 'utf8'),
);
const KEEP = process.argv.includes('--keep');
const EXPO_SDK = readOption('--expo');
const TIMEOUT_MS = 600_000;

const MIME_TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.otf': 'font/otf',
  '.ttf': 'font/ttf',
};

function readOption(name) {
  const index = process.argv.indexOf(name);

  return index === -1 ? undefined : process.argv[index + 1];
}

function pass(label, started) {
  console.log(
    `\x1b[32m✓\x1b[0m  ${label} \x1b[90m(${Date.now() - started}ms)\x1b[0m`,
  );
}

function run(command, args, cwd) {
  const started = Date.now();

  try {
    execFileSync(command, args, {
      cwd,
      encoding: 'utf8',
      stdio: 'pipe',
      timeout: TIMEOUT_MS,
      env: {...process.env, CI: '1', EXPO_NO_TELEMETRY: '1'},
    });
  } catch (error) {
    const output = [error.stdout, error.stderr].filter(Boolean).join('\n');

    throw new Error(
      `${command} ${args.join(' ')} failed:\n${output || error.message}`,
    );
  }

  pass(`${command} ${args.join(' ')}`, started);
}

function exportWeb(app, outputDirectory) {
  run(
    'bun',
    [
      'x',
      'expo',
      'export',
      '--platform',
      'web',
      '--output-dir',
      outputDirectory,
      '--clear',
    ],
    app,
  );
}

/**
 * Rewrites every `cpk-ui/<subpath>` import of a source file into one import
 * from the package root, so both bundle measurements are of the same screen.
 */
function withRootImports(source) {
  const subpathImport = /^import \{([^}]+)\} from 'cpk-ui\/[^']+';\n/gm;
  const names = [...source.matchAll(subpathImport)].flatMap((match) =>
    match[1].split(',').map((name) => name.trim()),
  );

  if (names.length === 0) {
    throw new Error('App.minimal.tsx has no cpk-ui subpath imports to rewrite');
  }

  let placed = false;

  return source.replace(subpathImport, () => {
    if (placed) return '';
    placed = true;

    return `import {${names.sort().join(', ')}} from 'cpk-ui';\n`;
  });
}

function listFiles(directory) {
  return fs
    .readdirSync(directory, {withFileTypes: true})
    .flatMap((entry) =>
      entry.isDirectory()
        ? listFiles(path.join(directory, entry.name))
        : [path.join(directory, entry.name)],
    );
}

function bundleSize(directory) {
  return listFiles(directory)
    .filter((file) => file.endsWith('.js'))
    .reduce((sum, file) => sum + fs.statSync(file).size, 0);
}

function serve(directory) {
  const server = http.createServer((request, response) => {
    const pathname = decodeURIComponent(request.url.split('?')[0]);
    const filePath = path.join(
      directory,
      pathname === '/' ? 'index.html' : pathname,
    );

    if (!filePath.startsWith(directory) || !fs.existsSync(filePath)) {
      response.writeHead(404).end();

      return;
    }

    response.writeHead(200, {
      'Content-Type':
        MIME_TYPES[path.extname(filePath)] || 'application/octet-stream',
    });
    fs.createReadStream(filePath).pipe(response);
  });

  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve(server));
  });
}

/**
 * Loads an exported bundle and uses the app: the screen renders, a press
 * opens the snackbar, and nothing is logged as an error on the way.
 */
async function renderInBrowser(directory, label) {
  const started = Date.now();
  const {chromium} = require('playwright');
  const server = await serve(directory);
  const browser = await chromium.launch();

  try {
    const page = await browser.newPage();
    const errors = [];

    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });

    await page.goto(`http://127.0.0.1:${server.address().port}/`);
    await page.getByText('cpk-ui', {exact: true}).waitFor({timeout: 30_000});

    const checkbox = page.getByRole('checkbox');

    // Only the full fixture screen has one.
    if (
      (await checkbox.count()) > 0 &&
      (await checkbox.getAttribute('aria-checked')) !== 'true'
    ) {
      throw new Error('The checkbox did not render as checked');
    }

    await page.getByRole('button', {name: 'Save'}).click();
    await page.getByText('Saved', {exact: true}).waitFor({timeout: 10_000});

    if (errors.length > 0) {
      throw new Error(`The page logged errors:\n${errors.join('\n')}`);
    }
  } catch (error) {
    throw new Error(`${label}: ${error.message}`);
  } finally {
    await browser.close();
    server.close();
  }

  pass(`${label} render and respond in a browser`, started);
}

async function main() {
  if (!fs.existsSync(path.join(LIB, 'index.js'))) {
    throw new Error('lib/index.js not found. Run `bun run build` first.');
  }

  const workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'cpk-ui-consumer-'));
  const app = path.join(workspace, 'app');

  try {
    run('npm', ['pack', '--pack-destination', workspace], LIB);

    const tarball = fs
      .readdirSync(workspace)
      .find((file) => file.endsWith('.tgz'));

    if (!tarball) {
      throw new Error('npm pack produced no tarball');
    }

    fs.cpSync(FIXTURE, app, {
      recursive: true,
      filter: (source) =>
        !['node_modules', 'dist', '.expo'].includes(path.basename(source)),
    });

    const manifestPath = path.join(app, 'package.json');
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

    manifest.dependencies['cpk-ui'] = `file:${path.join(workspace, tarball)}`;

    if (EXPO_SDK) {
      manifest.dependencies.expo = `~${EXPO_SDK}.0.0`;
    }

    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));

    run('bun', ['install'], app);

    if (EXPO_SDK) {
      // Aligns React, React Native and every Expo-managed package with the SDK.
      run('bun', ['x', 'expo', 'install', '--fix'], app);
    }

    const installed = path.join(app, 'node_modules', 'cpk-ui');

    if (fs.lstatSync(installed).isSymbolicLink()) {
      throw new Error('cpk-ui was linked, not installed from the tarball');
    }

    const versions = ['expo', 'react-native', 'react']
      .map((name) => {
        const {version} = JSON.parse(
          fs.readFileSync(
            path.join(app, 'node_modules', name, 'package.json'),
            'utf8',
          ),
        );

        return `${name} ${version}`;
      })
      .join(', ');

    run('bun', ['run', 'typecheck'], app);
    exportWeb(app, 'dist');

    const size = bundleSize(path.join(app, 'dist'));

    if (size === 0) {
      throw new Error('The web export produced no JavaScript bundle');
    }

    await renderInBrowser(path.join(app, 'dist'), 'Compiled styles');

    // The kstyled Babel plugin is optional. An app that never configured
    // Babel must bundle and render too.
    fs.rmSync(path.join(app, 'babel.config.js'));
    exportWeb(app, 'dist-runtime');
    await renderInBrowser(path.join(app, 'dist-runtime'), 'Runtime styles');

    // One smaller screen from subpath imports, the same screen from the
    // package root, then the same app without cpk-ui. The differences are what
    // the library, and the peers only it pulls in, add to a bundle that does
    // not tree-shake.
    const minimal = fs.readFileSync(path.join(app, 'App.minimal.tsx'), 'utf8');

    fs.writeFileSync(path.join(app, 'App.tsx'), minimal);
    exportWeb(app, 'dist-minimal');
    await renderInBrowser(path.join(app, 'dist-minimal'), 'Subpath imports');

    fs.writeFileSync(path.join(app, 'App.tsx'), withRootImports(minimal));
    exportWeb(app, 'dist-root');
    await renderInBrowser(path.join(app, 'dist-root'), 'Root imports');

    fs.writeFileSync(
      path.join(app, 'App.tsx'),
      [
        "import React from 'react';",
        "import {Text, View} from 'react-native';",
        '',
        'export default function App() {',
        '  return (',
        '    <View>',
        '      <Text>baseline</Text>',
        '    </View>',
        '  );',
        '}',
        '',
      ].join('\n'),
    );
    exportWeb(app, 'dist-baseline');

    const baseline = bundleSize(path.join(app, 'dist-baseline'));
    const added = {
      'a provider, a heading and a button from the package root': [
        (bundleSize(path.join(app, 'dist-root')) - baseline) / 1024,
        BUDGET.addedWebKb,
      ],
      'the same screen from subpaths': [
        (bundleSize(path.join(app, 'dist-minimal')) - baseline) / 1024,
        BUDGET.minimalWebKb,
      ],
    };

    for (const [what, [cost, budget]] of Object.entries(added)) {
      if (cost > budget) {
        throw new Error(
          `Importing ${what} adds ${cost.toFixed(0)} kB to the web bundle, over the budget of ${budget} kB in scripts/bundle-budget.json. Shrink it, or raise the budget in the same pull request and say why.`,
        );
      }
    }

    console.log(
      `\n\x1b[32m✓ Consumer app works from ${tarball}\x1b[0m \x1b[90m(${versions})\x1b[0m`,
    );
    for (const [what, [cost, budget]] of Object.entries(added)) {
      console.log(
        `  \x1b[90m${what}: +${cost.toFixed(0)} kB of web bundle (budget ${budget} kB)\x1b[0m`,
      );
    }
    console.log();
  } finally {
    if (KEEP) {
      console.log(`Kept ${workspace}`);
    } else {
      fs.rmSync(workspace, {recursive: true, force: true});
    }
  }
}

main().catch((error) => {
  console.error(`\n\x1b[31m✗ ${error.message}\x1b[0m\n`);
  process.exit(1);
});
